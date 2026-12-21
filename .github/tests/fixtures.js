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

export const test = base.extend({
  // Override per test with test.use({ start: {...} })
  start: [{ book: 'John', chapter: 3, testament: 'nt', translation: 'kjv' }, { option: true }],
  supa: async ({}, use) => { await use(new FakeSupabase()); },
  context: async ({ context, supa, start }, use) => {
    await supa.attach(context);
    for (const [re, file] of LIBS) {
      await context.route(re, r => r.fulfill({ path: file, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
    }
    await context.route(/fonts\.googleapis\.com|fonts\.gstatic\.com|fonts\.cdnfonts\.com|bolls\.life|bible\.helloao\.org/, r => r.abort());
    await context.addInitScript(pos => {
      if (!localStorage.getItem('biblePos')) localStorage.setItem('biblePos', JSON.stringify(pos));
    }, start);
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
    await page.goto('/bible-reader.html');
    await expect(page.locator('.verse-block[data-verse]').first()).toBeVisible();
    // Wait for the anonymous session so highlight writes have a user
    await expect.poll(() => page.evaluate(() => typeof currentAuthUser !== 'undefined' && !!currentAuthUser)).toBe(true);
    await use(page);
  },
});
export { expect };
