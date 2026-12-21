// Fast checks for every PR (no browser). Run from .github/tests: `npm run static`.
// Exits non-zero on any failure; in GitHub Actions failures also appear as file annotations.
//
//  1. The scripts of each HTML page (inline and local <script src> files) parse, use no undefined names and don't declare the same
//     function twice. The scripts of one page share a global scope in the browser, so they are
//     checked as one program, each at its original line number.
//  2. Every inline handler (onclick="…" etc.) only calls things that exist.
//  3. service-worker.js and atlas.js pass the same checks.
//  4. Every tracked JSON file parses.
//  5. Files the service worker precaches, and the editor bundle the reader loads, exist.
//  6. If the PR changes anything that gets deployed, the service-worker cache version is bumped
//     (needs BASE_REF, e.g. origin/master; skipped when it is not set).

import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, relative } from 'node:path';
import { Linter } from 'eslint';
import globals from 'globals';

const ROOT = resolve(import.meta.dirname, '../..');
const inCI = !!process.env.GITHUB_ACTIONS;
const failures = [];

function fail(file, line, msg) {
  failures.push({ file, line, msg });
  if (inCI) console.log(`::error file=${file}${line ? `,line=${line}` : ''}::${msg.replace(/\n/g, ' ')}`);
  else console.log(`  ✗ ${file}${line ? ':' + line : ''}  ${msg}`);
}
const read = f => readFileSync(resolve(ROOT, f), 'utf8');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();

// Globals that come from libraries loaded by <script src> or on demand
const LIBRARY_GLOBALS = { supabase: 'readonly', docx: 'readonly', Tiptap: 'readonly', Atlas: 'readonly' };

const RULES = {
  'no-undef': 'error',            // a misspelt or deleted function / variable
  'no-redeclare': 'error',        // two functions with one name: the later one silently wins
  'no-dupe-keys': 'error',
  'no-dupe-args': 'error',
  'no-const-assign': 'error',
  'no-unreachable': 'error',
  'no-self-assign': 'error',
  'valid-typeof': 'error',
};

const linter = new Linter({ configType: 'flat' });
function lint(file, source, env) {
  const messages = linter.verify(source, [{
    languageOptions: { ecmaVersion: 'latest', sourceType: 'script', globals: { ...env, ...LIBRARY_GLOBALS } },
    rules: RULES,
  }], { filename: file.endsWith('.js') ? file : file + '.js' });
  messages.forEach(m => fail(file, m.line, m.message + (m.ruleId ? ` (${m.ruleId})` : '')));
  return messages.length;
}

const decode = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// ── 1–2. HTML pages ──
function checkPage(file) {
  const html = read(file);
  const lineOf = idx => html.slice(0, idx).split('\n').length;
  // The page's scripts in document order: inline ones (at their HTML line) and local <script src>
  // files (from line 1). CDN libraries are skipped. They all share one global scope in the browser.
  const segments = [];
  let inline = 0, external = 0, handlers = 0;
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    const start = lineOf(m.index + m[0].indexOf('>') + 1);
    const src = (attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/) || [])[1];
    if (src) {
      if (/^(https?:)?\/\//.test(src)) continue;
      const local = src.replace(/^\//, '').replace(/[?#].*$/, '');
      if (!existsSync(resolve(ROOT, local))) { fail(file, lineOf(m.index), `<script src="${src}"> points to a missing file`); continue; }
      segments.push({ file: local, line: 1, text: read(local) });
      external++;
      continue;
    }
    if (/type\s*=\s*["']application\/(ld\+)?json["']/i.test(attrs)) {
      try { JSON.parse(m[2]); } catch (e) { fail(file, start, 'Invalid JSON in <script>: ' + e.message); }
      continue;
    }
    if (/type\s*=\s*["']module["']/i.test(attrs)) { fail(file, start, 'Module scripts are not covered by these checks yet'); continue; }
    segments.push({ file, line: start, text: m[2] });
    inline++;
  }
  // Local stylesheets must exist too
  for (const m of html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)) {
    const href = (m[0].match(/href=["']([^"']+)["']/) || [])[1];
    if (!href || /^(https?:)?\/\//.test(href)) continue;
    const local = href.replace(/^\//, '').replace(/[?#].*$/, '');
    if (!existsSync(resolve(ROOT, local))) fail(file, lineOf(m.index), `<link href="${href}"> points to a missing file`);
  }
  // One program; `where` maps each of its lines back to [file, line]
  const where = [];
  segments.forEach(sg => sg.text.split('\n').forEach((_, i) => where.push([sg.file, sg.line + i])));
  const program = segments.map(sg => sg.text).join('\n');
  // Inline handlers (outside <script>): wrap each as a function so `event` and `this` are defined
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, m => m.replace(/[^\n]/g, ' '));
  const extra = [];
  for (const m of markup.matchAll(/\s(on[a-z]+)\s*=\s*"([^"]*)"/g)) {
    extra.push(`/* ${m[1]} @${lineOf(m.index)} */ (function (event) { ${decode(m[2]).replace(/\n/g, " ")} });`);
    handlers++;
  }
  // Handlers go after the scripts so their names resolve against every script
  const handlerStart = where.length;
  const source = program + '\n' + extra.join('\n');
  // Functions published as `window.name = …` are globals too
  const published = Object.fromEntries([...program.matchAll(/\bwindow\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)].map(m => [m[1], 'writable']));
  const messages = linter.verify(source, [{
    languageOptions: { ecmaVersion: 'latest', sourceType: 'script', globals: { ...globals.browser, ...LIBRARY_GLOBALS, ...published } },
    rules: RULES,
  }], { filename: file.endsWith('.js') ? file : file + '.js' });
  for (const msg of messages) {
    const text = msg.message + (msg.ruleId ? ` (${msg.ruleId})` : '');
    if (msg.line > handlerStart) {
      const src = extra[msg.line - handlerStart - 1] || '';
      const at = (src.match(/@(\d+)/) || [])[1];
      const attr = (src.match(/\/\* (on[a-z]+)/) || [])[1];
      fail(file, at ? +at : null, `Inline ${attr || 'handler'}: ${text}`);
    } else {
      const [f, l] = where[msg.line - 1] || [file, null];
      fail(f, l, text);
    }
  }
  console.log(`  ${file}: ${inline} inline + ${external} local script files, ${handlers} inline handlers`);
}

console.log('Scripts');
['bible-reader.html', 'index.html', 'privacy.html', 'terms.html'].filter(f => existsSync(resolve(ROOT, f))).forEach(checkPage);
lint('service-worker.js', read('service-worker.js'), globals.serviceworker);
console.log('  service-worker.js');
if (existsSync(resolve(ROOT, 'atlas.js'))) { lint('atlas.js', read('atlas.js'), globals.browser); console.log('  atlas.js'); }

// ── 4. JSON ──
console.log('JSON');
const jsonFiles = git('ls-files', '*.json').split('\n').filter(f => f && !f.includes('node_modules/'));
let jsonOk = 0;
for (const f of jsonFiles) {
  try { JSON.parse(read(f)); jsonOk++; } catch (e) { fail(f, null, 'Invalid JSON: ' + e.message); }
}
console.log(`  ${jsonOk}/${jsonFiles.length} tracked JSON files parse`);

// ── 5. Files that are loaded by name ──
console.log('Referenced files');
const sw = read('service-worker.js');
const listed = [...sw.matchAll(/const (?:REQUIRED|SHELL)\s*=\s*\[([\s\S]*?)\]/g)]
  .flatMap(m => [...m[1].replace(/\/\/.*$/gm, '').matchAll(/'([^']+)'/g)].map(x => x[1]));   // comments ignored
const reader = read('bible-reader.html');
// The reader page plus its local script files (where TIPTAP_SRC lives)
const readerCode = reader + [...reader.matchAll(/<script\b[^>]*\bsrc="\/(js\/[^"?]+)/g)].map(m => '\n' + read(m[1])).join('');
const tiptap = (readerCode.match(/const TIPTAP_SRC\s*=\s*'([^']+)'/) || [])[1];
if (!tiptap) fail('js/study.js', null, 'TIPTAP_SRC not found');
const tracked = new Set(git('ls-files').split('\n'));
for (const p of [...listed, tiptap].filter(Boolean)) {
  const f = p.replace(/^\//, '').replace(/[?#].*$/, '');
  if (!tracked.has(f)) fail('service-worker.js', null, `${p} is loaded by name but is not a tracked file`);
}
console.log(`  ${listed.length} precached + editor bundle checked`);
// The reader's CSS/JS URLs carry the cache version (?v=N): all must match it, or browsers could mix releases
const swVersion = (sw.match(/coc-bible-v(\d+)/) || [])[1];
for (const [f, text] of [['bible-reader.html', reader], ['service-worker.js', sw]]) {
  for (const m of text.matchAll(/\/(?:css|js)\/[\w.-]+\.(?:css|js)\?v=(\d+)/g)) {
    if (m[1] !== swVersion) fail(f, text.slice(0, m.index).split('\n').length, `${m[0]} does not match the cache version v${swVersion}. Run .github/scripts/bump-sw.sh`);
  }
}
for (const m of reader.matchAll(/(?:href|src)="(\/(?:css|js)\/[^"]+)"/g)) {
  if (!listed.includes(m[1])) fail('service-worker.js', null, `${m[1]} is loaded by the reader but not precached (add it to REQUIRED), so the reader would break offline`);
}

// ── 6. Service-worker version bump ──
console.log('Service-worker version');
const base = process.env.BASE_REF;
if (!base) {
  console.log('  skipped (set BASE_REF, e.g. origin/master, to check)');
} else {
  const mergeBase = git('merge-base', base, 'HEAD');
  // Against the working tree, so uncommitted changes count locally (in CI it equals HEAD)
  const changed = git('diff', '--name-only', mergeBase).split('\n').filter(Boolean);
  // Mirrors the deploy workflow: these are never uploaded
  const deployed = changed.filter(f => !f.startsWith('.github/') && f !== 'handoff.md' && f !== 'CLAUDE.md');
  const version = src => +((src.match(/coc-bible-v(\d+)/) || [])[1] || 0);
  const before = version(git('show', `${mergeBase}:service-worker.js`));
  const after = version(sw);
  if (deployed.length && after <= before) {
    const line = sw.split('\n').findIndex(l => /const CACHE\s*=/.test(l)) + 1;
    fail('service-worker.js', line || null, `Deployed files changed (${deployed.slice(0, 5).join(', ')}${deployed.length > 5 ? ', …' : ''}) but the cache version is still v${after}. Run .github/scripts/bump-sw.sh`);
  } else {
    console.log(deployed.length ? `  v${before} → v${after}` : '  no deployed files changed');
  }
}

console.log(failures.length ? `\n${failures.length} problem(s) found` : '\nAll static checks passed');
process.exit(failures.length ? 1 : 0);
