// An in-memory stand-in for the church Supabase project, so tests never create users or rows
// in the real one. Covers what the reader uses: anonymous sign-in, session refresh/user/logout,
// and the `highlights` table (select, upsert, update, delete) with per-user rows like RLS.
const SUPA = /^https:\/\/[a-z0-9]+\.supabase\.co\//;

const b64url = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');

export class FakeSupabase {
  constructor() { this.users = new Map(); this.rows = []; this.signups = 0; this.requests = []; }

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

    // ── highlights table ──
    if (path === '/rest/v1/highlights') {
      const user = this.userFrom(req);
      const mine = r => user && r.user_id === user.id;               // row-level security
      const filters = [...url.searchParams].filter(([k]) => !['select', 'on_conflict', 'columns'].includes(k))
        .map(([k, v]) => [k, v.replace(/^eq\./, '')]);
      const match = r => mine(r) && filters.every(([k, v]) => String(r[k]) === v);
      const wantsRows = /return=representation/.test(req.headers()['prefer'] || '');
      if (req.method() === 'GET') {
        const rows = this.rows.filter(mine);
        return json(200, rows, { 'content-range': `0-${Math.max(rows.length - 1, 0)}/*` });
      }
      if (req.method() === 'POST') {   // upsert on (user_id, book, chapter, verse)
        const body = [].concat(JSON.parse(req.postData() || '[]'));
        if (body.some(r => !user || r.user_id !== user.id)) return json(403, { message: 'new row violates row-level security policy' });
        const keepExisting = /resolution=ignore-duplicates/.test(req.headers()['prefer'] || '');
        const written = [];
        body.forEach(r => {
          const i = this.rows.findIndex(x => x.user_id === r.user_id && x.book === r.book && x.chapter === r.chapter && x.verse === r.verse);
          if (i >= 0) { if (!keepExisting) { this.rows[i] = { ...this.rows[i], ...r }; written.push(this.rows[i]); } }
          else { const row = { id: 'h' + this.rows.length, ...r }; this.rows.push(row); written.push(row); }
        });
        return json(201, wantsRows ? written : undefined);   // like Postgres: skipped rows are not returned
      }
      if (req.method() === 'PATCH') {
        const patch = JSON.parse(req.postData() || '{}');
        const hit = this.rows.filter(match);
        hit.forEach(r => Object.assign(r, patch));
        return json(200, wantsRows ? hit : undefined);
      }
      if (req.method() === 'DELETE') {
        this.rows = this.rows.filter(r => !match(r));
        return json(204, undefined);
      }
    }
    return json(404, { message: `fake supabase: ${req.method()} ${path} not handled` });
  }
}
