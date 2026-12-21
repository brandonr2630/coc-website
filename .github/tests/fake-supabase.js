// An in-memory stand-in for the church Supabase project, so tests never create users or rows
// in the real one. Covers what the reader uses: anonymous sign-in, session refresh/user/logout,
// and the `highlights` and `notes_sessions` tables (select, upsert, update, delete) with per-user
// rows like RLS. `missingTables` simulates a table that has not been created yet.
const SUPA = /^https:\/\/[a-z0-9]+\.supabase\.co\//;

const b64url = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');

export class FakeSupabase {
  constructor() {
    this.users = new Map(); this.tables = { highlights: [], notes_sessions: [] };
    this.missingTables = new Set(); this.writes = []; this.signups = 0; this.requests = [];
  }
  get rows() { return this.tables.highlights; }       // older tests read the highlights table as .rows
  set rows(v) { this.tables.highlights = v; }
  get notes() { return this.tables.notes_sessions; }

  // A signed-up (non-anonymous) account; its password is always 'correct horse'
  addAccount(email) {
    const id = '11111111-0000-4000-8000-' + String(this.users.size + 1).padStart(12, '0');
    const user = { id, aud: 'authenticated', role: 'authenticated', is_anonymous: false, email,
                   identities: [{ provider: 'email', identity_data: { email } }], app_metadata: { provider: 'email' },
                   user_metadata: {}, created_at: new Date().toISOString() };
    this.users.set(id, user);
    return user;
  }
  userByEmail(email) { return [...this.users.values()].find(u => u.email === email) || null; }

  token(user) {
    const now = Math.floor(Date.now() / 1000);
    return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: user.id, role: 'authenticated', aud: 'authenticated',
      is_anonymous: user.is_anonymous, iat: now, exp: now + 3600, session_id: user.id })}.c2ln`;
  }
  session(user) {
    const now = Math.floor(Date.now() / 1000);
    return { access_token: this.token(user), token_type: 'bearer', expires_in: 3600, expires_at: now + 3600,
             refresh_token: 'r-' + user.id, user };
  }
  userFrom(req) {
    const m = (req.headers()['authorization'] || '').match(/Bearer (.+)/);
    if (!m) return null;
    try { return this.users.get(JSON.parse(Buffer.from(m[1].split('.')[1], 'base64url')).sub) || null; } catch { return null; }
  }

  async attach(context) {
    await context.route(SUPA, route => this.handle(route));
  }

  async handle(route) {
    const req = route.request();
    const url = new URL(req.url());
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*',
                   'access-control-expose-headers': 'content-range' };
    const json = (status, body, extra) => route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json', ...extra },
      body: body === undefined ? '' : JSON.stringify(body) });
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    this.requests.push(`${req.method()} ${url.pathname}`);
    const path = url.pathname;

    // ── Auth ──
    if (path === '/auth/v1/signup') {
      const id = '00000000-0000-4000-8000-' + String(++this.signups).padStart(12, '0');
      const user = { id, aud: 'authenticated', role: 'authenticated', is_anonymous: true, email: '', identities: [],
                     app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
      this.users.set(id, user);
      return json(200, this.session(user));
    }
    if (path === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
      const { email, password } = JSON.parse(req.postData() || '{}');
      const user = this.userByEmail(email);
      if (!user || password !== 'correct horse') return json(400, { error: 'invalid_grant', error_description: 'Invalid login credentials' });
      return json(200, this.session(user));
    }
    if (path === '/auth/v1/token') {
      const id = (JSON.parse(req.postData() || '{}').refresh_token || '').replace(/^r-/, '');
      const user = this.users.get(id);
      return user ? json(200, this.session(user)) : json(400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token' });
    }
    if (path === '/auth/v1/user') { const u = this.userFrom(req); return u ? json(200, u) : json(401, { message: 'invalid JWT' }); }
    if (path === '/auth/v1/logout') return route.fulfill({ status: 204, headers: cors });
    if (path === '/auth/v1/settings') return json(200, { external: { google: true, email: true, anonymous_users: true } });

    // ── Tables (highlights, notes_sessions): per-user rows, like row-level security ──
    const table = (path.match(/^\/rest\/v1\/([a-z_]+)$/) || [])[1];
    if (table) {
      if (this.missingTables.has(table)) return json(404, { code: 'PGRST205', message: `Could not find the table 'public.${table}' in the schema cache` });
      const rows = this.tables[table] || (this.tables[table] = []);
      const user = this.userFrom(req);
      const mine = r => user && r.user_id === user.id;
      const filters = [...url.searchParams].filter(([k]) => !['select', 'on_conflict', 'columns'].includes(k))
        .map(([k, v]) => [k, v.replace(/^eq\./, '')]);
      const match = r => mine(r) && filters.every(([k, v]) => String(r[k]) === v);
      const prefer = req.headers()['prefer'] || '';
      const wantsRows = /return=representation/.test(prefer);
      if (req.method() === 'GET') {
        const out = rows.filter(match);
        return json(200, out, { 'content-range': `0-${Math.max(out.length - 1, 0)}/*` });
      }
      if (req.method() === 'POST') {   // upsert on the on_conflict columns
        const body = [].concat(JSON.parse(req.postData() || '[]'));
        const denied = body.some(r => !user || r.user_id !== user.id) || (table === 'notes_sessions' && user && user.is_anonymous);
        if (denied) return json(403, { code: '42501', message: 'new row violates row-level security policy' });
        const keys = (url.searchParams.get('on_conflict') || 'id').split(',');
        const keepExisting = /resolution=ignore-duplicates/.test(prefer);
        const written = [];
        body.forEach(r => {
          const i = rows.findIndex(x => keys.every(k => x[k] === r[k]));
          if (i >= 0) { if (!keepExisting) { rows[i] = { ...rows[i], ...r }; written.push(rows[i]); } }
          else { const row = { ...r }; rows.push(row); written.push(row); }
        });
        this.writes.push({ table, count: body.length });
        return json(201, wantsRows ? written : undefined);   // like Postgres: skipped rows are not returned
      }
      if (req.method() === 'PATCH') {
        const patch = JSON.parse(req.postData() || '{}');
        const hit = rows.filter(match);
        hit.forEach(r => Object.assign(r, patch));
        return json(200, wantsRows ? hit : undefined);
      }
      if (req.method() === 'DELETE') {
        this.tables[table] = rows.filter(r => !match(r));
        return json(204, undefined);
      }
    }
    return json(404, { message: `fake supabase: ${req.method()} ${path} not handled` });
  }
}
