// Fast checks for every PR (no browser). Run from .github/tests: `npm run static`.
// Exits non-zero on any failure; in GitHub Actions failures also appear as file annotations.
//
//  1. Inline scripts in the HTML pages parse, use no undefined names and don't declare the same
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
  const lines = html.split('\n').length;
  const program = new Array(lines).fill('');
  let scripts = 0, handlers = 0;
  const lineOf = idx => html.slice(0, idx).split('\n').length;

  // Inline scripts, placed on their own lines so line numbers match the HTML file
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    if (/\bsrc\s*=/.test(attrs)) continue;
    const start = lineOf(m.index + m[0].indexOf('>') + 1);
    if (/type\s*=\s*["']application\/(ld\+)?json["']/i.test(attrs)) {
      try { JSON.parse(m[2]); } catch (e) { fail(file, start, 'Invalid JSON in <script>: ' + e.message); }
      continue;
    }
    if (/type\s*=\s*["']module["']/i.test(attrs)) { fail(file, start, 'Module scripts are not covered by these checks yet'); continue; }
    m[2].split('\n').forEach((l, i) => { program[start - 1 + i] = (program[start - 1 + i] ? program[start - 1 + i] + ' ' : '') + l; });
    scripts++;
  }
  // Inline handlers (outside <script>): wrap each as a function so `event` and `this` are defined
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, m => m.replace(/[^\n]/g, ' '));
  const extra = [];
  for (const m of markup.matchAll(/\s(on[a-z]+)\s*=\s*"([^"]*)"/g)) {
    extra.push(`/* ${m[1]} @${lineOf(m.index)} */ (function (event) { ${decode(m[2]).replace(/\n/g, " ")} });`);
    handlers++;
  }
  // Handlers go after the page so their names resolve against every script; map lines back
  const handlerStart = program.length;
  const source = program.join('\n') + '\n' + extra.join('\n');
  // Functions published as `window.name = …` are globals too
  const published = Object.fromEntries([...program.join('\n').matchAll(/\bwindow\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)].map(m => [m[1], 'writable']));
  const messages = linter.verify(source, [{
    languageOptions: { ecmaVersion: 'latest', sourceType: 'script', globals: { ...globals.browser, ...LIBRARY_GLOBALS, ...published } },
    rules: RULES,
  }], { filename: file.endsWith('.js') ? file : file + '.js' });
  for (const msg of messages) {
    if (msg.line > handlerStart) {
      const src = extra[msg.line - handlerStart - 1] || '';
      const at = (src.match(/@(\d+)/) || [])[1];
      const attr = (src.match(/\/\* (on[a-z]+)/) || [])[1];
      fail(file, at ? +at : null, `Inline ${attr || 'handler'}: ${msg.message}${msg.ruleId ? ` (${msg.ruleId})` : ''}`);
    } else {
      fail(file, msg.line, msg.message + (msg.ruleId ? ` (${msg.ruleId})` : ''));
    }
  }
  console.log(`  ${file}: ${scripts} inline scripts, ${handlers} inline handlers`);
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
  .flatMap(m => [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]));
const reader = read('bible-reader.html');
const tiptap = (reader.match(/const TIPTAP_SRC\s*=\s*'([^']+)'/) || [])[1];
if (!tiptap) fail('bible-reader.html', null, 'TIPTAP_SRC not found');
const tracked = new Set(git('ls-files').split('\n'));
for (const p of [...listed, tiptap].filter(Boolean)) {
  const f = p.replace(/^\//, '');
  if (!tracked.has(f)) fail('service-worker.js', null, `${p} is loaded by name but is not a tracked file`);
}
console.log(`  ${listed.length} precached + editor bundle checked`);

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
