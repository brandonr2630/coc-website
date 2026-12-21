import { test, expect } from '../fixtures.js';

const pick = async (page, verses, color = 'yellow') => {
  for (const v of verses) await page.click(`#v${v} .verse-num`);
  await page.click('#selection-bar .sel-btn:has-text("Highlight")');
  await page.click(`#hl-swatches .hl-swatch[data-color="${color}"]`);
};

test('a highlight is saved and comes back after reload', async ({ reader: page, supa }) => {
  await pick(page, [16]);
  await expect(page.locator('#v16')).toHaveClass(/hl-yellow/);
  await expect.poll(() => supa.rows.length).toBe(1);
  await page.reload();
  await expect(page.locator('#v16')).toHaveClass(/hl-yellow/);
});

test.describe('with the service worker running', () => {
  test.use({ serviceWorkers: 'allow' });
  // Regression: the worker cached the first (empty) highlights response and replayed it forever
  test('highlights are never served from the worker cache', async ({ reader: page, supa }) => {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await expect(page.locator('.verse-block[data-verse]').first()).toBeVisible();
    await pick(page, [3]);
    await expect.poll(() => supa.rows.length).toBe(1);
    await page.reload();
    await expect(page.locator('#v3')).toHaveClass(/hl-yellow/);
  });
});

test('a failed save is undone and reported', async ({ reader: page, context }) => {
  await context.route(/supabase\.co\/rest\/v1\/highlights/, r => r.request().method() === 'GET' ? r.fallback()
    : r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"boom"}', headers: { 'access-control-allow-origin': '*' } }));
  await pick(page, [5]);
  await expect(page.locator('#auth-toast')).toContainText('Highlight not saved');
  await expect(page.locator('#v5')).not.toHaveClass(/hl-yellow/);
});

test('tags: added from the selection picker, shown in the text, open My Highlights filtered', async ({ reader: page, supa }) => {
  await page.click('#v16 .verse-num'); await page.click('#v17 .verse-num');
  await page.click('#selection-bar .sel-btn:has-text("Highlight")');
  await expect(page.locator('#hl-tags-section .hl-tags-label')).toHaveText('Tags · all 2 verses');
  await page.fill('#hl-tag-input', 'grace'); await page.click('.hl-tag-add-btn');
  await expect(page.locator('#v16 .verse-tag')).toHaveText('grace');
  await expect(page.locator('#v17 .verse-tag')).toHaveText('grace');
  await expect.poll(() => supa.rows.filter(r => (r.tags || []).includes('grace')).length).toBe(2);
  await page.mouse.click(5, 300);                                   // close the picker
  await page.click('#v16 .verse-tag');
  await expect(page.locator('#hl-panel')).toHaveClass(/visible/);
  await expect(page.locator('.hl-tag-filter-chip.active')).toContainText('grace');
  await expect(page.locator('.hl-verse-row')).toHaveCount(2);
});
