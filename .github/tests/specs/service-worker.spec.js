import { test, expect } from '../fixtures.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '../../..');
test.use({ serviceWorkers: 'allow' });

// Load once, then reload so the page is controlled by the worker and has filled its caches
async function underWorker(page) {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await expect(page.locator('#v16 .verse-text')).toBeVisible();
}
const cacheNames = page => page.evaluate(() => caches.keys());
const cachedUrls = page => page.evaluate(async () => {
  const out = [];
  for (const name of await caches.keys()) for (const req of await (await caches.open(name)).keys()) out.push(req.url);
  return out;
});
const kjvInDataCache = page => page.evaluate(async () => !!(await (await caches.open('coc-bible-data-v1')).match('/kjv.json')));

test('the reader works offline after one visit, including other chapters', async ({ reader: page, context }) => {
  await underWorker(page);
  await expect.poll(() => kjvInDataCache(page)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#v16 .verse-text')).toContainText('For God so loved the world');
  await page.evaluate(() => goChapter(1));
  await expect(page.locator('#v1 .verse-text')).toContainText('When therefore the Lord knew');
  await context.setOffline(false);
});

test('only allow-listed requests are cached (never Supabase or other services)', async ({ reader: page }) => {
  await underWorker(page);
  await page.click('#v16 .verse-num');
  await page.click('#selection-bar .sel-btn:has-text("Highlight")');
  await page.click('#hl-swatches .hl-swatch[data-color="yellow"]');
  await page.reload();
  const origin = new URL(page.url()).origin;
  const foreign = (await cachedUrls(page)).filter(u => !u.startsWith(origin) &&
    !/^https:\/\/cdn\.jsdelivr\.net\/npm\/(@supabase\/supabase-js@2\.118\.0|docx@8\.5\.0)\//.test(u));
  expect(foreign).toEqual([]);
  expect((await cachedUrls(page)).some(u => u.includes('supabase.co'))).toBe(false);
});

test('a new version replaces the app cache but keeps downloaded data', async ({ reader: page, context }) => {
  await underWorker(page);
  await expect.poll(() => kjvInDataCache(page)).toBe(true);
  const current = (readFileSync(resolve(ROOT, 'service-worker.js'), 'utf8').match(/coc-bible-v\d+/) || [])[0];
  expect(await cacheNames(page)).toContain(current);
  // The test server now serves the same worker under a new version name, as the next deploy would
  await context.addCookies([{ name: 'sw_version', value: '99999', url: page.url() }]);
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await expect.poll(() => cacheNames(page), { timeout: 15000 }).toEqual(expect.arrayContaining(['coc-bible-v99999', 'coc-bible-data-v1']));
  await expect.poll(() => cacheNames(page)).not.toContain(current);
  expect(await kjvInDataCache(page)).toBe(true);
});

test('a changed data file on the server is picked up by the daily check', async ({ reader: page, context }) => {
  await underWorker(page);
  await expect.poll(() => kjvInDataCache(page)).toBe(true);
  // Make the check due, and have the server answer it with a new version of kjv.json
  await page.evaluate(async () => (await caches.open('coc-bible-data-v1')).put('/__sw-checked__', new Response('{}')));
  const kjv = JSON.parse(readFileSync(resolve(ROOT, 'kjv.json'), 'utf8'));
  kjv['43']['3']['16'] = 'UPDATED TEXT for the cache test';
  let conditional = false;
  await context.route(/\/kjv\.json$/, r => {
    if (r.request().headers()['if-none-match']) conditional = true;
    return r.fulfill({ body: JSON.stringify(kjv), contentType: 'application/json', headers: { etag: '"updated"' } });
  });
  await page.reload();                                  // served from cache; the check runs behind it
  await expect(page.locator('#v16 .verse-text')).toContainText('For God so loved the world');
  await expect.poll(() => page.evaluate(async () => (await (await caches.open('coc-bible-data-v1')).match('/kjv.json')).headers.get('etag'))).toBe('"updated"');
  expect(conditional).toBe(true);                       // it asked "has this changed?", not a blind download
  await page.reload();
  await expect(page.locator('#v16 .verse-text')).toContainText('UPDATED TEXT for the cache test');
});

test('an unchanged data file costs only a 304 and is not re-checked for a day', async ({ reader: page }) => {
  await underWorker(page);
  await expect.poll(() => kjvInDataCache(page)).toBe(true);
  await page.evaluate(async () => (await caches.open('coc-bible-data-v1')).put('/__sw-checked__', new Response('{}')));
  const statuses = [];
  // Only the worker's own network requests (not the cached copy it hands the page)
  page.context().on('response', r => { if (r.url().endsWith('/kjv.json') && r.request().serviceWorker()) statuses.push(r.status()); });
  await page.reload();
  await expect.poll(() => page.evaluate(async () => {
    const res = await (await caches.open('coc-bible-data-v1')).match('/__sw-checked__');
    return Object.keys(await res.json()).some(u => u.endsWith('/kjv.json'));
  })).toBe(true);
  expect(statuses).toEqual([304]);
  statuses.length = 0;
  await page.reload();
  await expect(page.locator('#v16 .verse-text')).toBeVisible();
  await page.waitForTimeout(500);
  expect(statuses).toEqual([]);                         // within the day: no request at all
});
