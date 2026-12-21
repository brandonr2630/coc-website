// Shared test setup: fake Supabase, pinned libraries served locally, external fonts and the
// NKJV API blocked, the reader opened at a chosen passage, and page errors collected.
import { test as base, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { FakeSupabase } from './fake-supabase.js';

const NM = resolve(import.meta.dirname, 'node_modules');
const LIBS = [
  [/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2\.118\.0\//, `${NM}/@supabase/supabase-js/dist/umd/supabase.js`],
  [/cdn\.jsdelivr\.net\/npm\/docx@8\.5\.0\//, `${NM}/docx/build/index.umd.js`],
];

// Everything a page needs before it loads: fake Supabase, local libraries, blocked externals
export async function prepareContext(context, supa, start = DEFAULT_START) {
  await supa.attach(context);
  for (const [re, file] of LIBS) {
    await context.route(re, r => r.fulfill({ path: file, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
  }
  await context.route(/fonts\.googleapis\.com|fonts\.gstatic\.com|fonts\.cdnfonts\.com|bolls\.life|bible\.helloao\.org/, r => r.abort());
  await context.addInitScript(pos => {
    if (!localStorage.getItem('biblePos')) localStorage.setItem('biblePos', JSON.stringify(pos));
  }, start);
}

// Open the reader and wait for the anonymous session
export async function openReader(page) {
  await page.goto('/bible-reader.html');
  await expect(page.locator('.verse-block[data-verse]').first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => typeof currentAuthUser !== 'undefined' && !!currentAuthUser)).toBe(true);
}

// Sign in through the sign-in dialog (fake accounts use the password 'correct horse')
export async function signInWithEmail(page, email) {
  await page.evaluate(() => openAuthModal('signin'));
  await page.fill('#auth-email', email);
  await page.fill('#auth-password', 'correct horse');
  await page.click('.auth-btn-primary:has-text("Sign in")');
  await expect(page.locator('#auth-status-row')).toHaveText(email);
}

const DEFAULT_START = { book: 'John', chapter: 3, testament: 'nt', translation: 'kjv' };

export const test = base.extend({
  // Override per test with test.use({ start: {...} })
  start: [DEFAULT_START, { option: true }],
  supa: async ({}, use) => { await use(new FakeSupabase()); },
  context: async ({ context, supa, start }, use) => {
    await prepareContext(context, supa, start);
    await use(context);
  },
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.errors = errors;
    await use(page);
    expect(errors, 'uncaught errors in the page').toEqual([]);
  },
  reader: async ({ page }, use) => {
    await openReader(page);
    await use(page);
  },
});
export { expect };
