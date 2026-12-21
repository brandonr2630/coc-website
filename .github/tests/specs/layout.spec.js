import { test, expect } from '../fixtures.js';

const box = (page, sel) => page.locator(sel).evaluate(el => { const r = el.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right) }; });

test('wide screens: notes open beside the reader and the divider resizes and is remembered', async ({ reader: page }) => {
  await page.evaluate(() => openNotesPanel());
  await expect(page.locator('body')).toHaveClass(/notes-split/);
  const notes = await box(page, '#notes-panel');
  expect(notes.right).toBe(1440);
  expect(notes.left).toBeGreaterThan(700);                          // reader keeps the left side
  const h = await page.locator('#notes-split-handle').boundingBox();
  await page.mouse.move(h.x + h.width / 2, 450); await page.mouse.down();
  await page.mouse.move(h.x - 150, 450, { steps: 6 }); await page.mouse.up();
  const wider = await box(page, '#notes-panel');
  expect(notes.left - wider.left).toBeGreaterThan(140);
  await page.mouse.move(wider.left, 450); await page.mouse.down(); await page.mouse.move(50, 450, { steps: 6 }); await page.mouse.up();
  expect((await box(page, '#notes-panel')).left).toBe(380);       // reader minimum
  await page.reload(); await page.evaluate(() => openNotesPanel());
  expect((await box(page, '#notes-panel')).left).toBe(380);       // remembered
});

test('wide screens: study tools open as tabs beside Notes', async ({ reader: page }) => {
  await page.evaluate(() => { openNotesPanel(); openHighlightsPanel(); openDictionaryPanel(); });
  const tabs = page.locator('#side-tabs .side-tab');
  await expect(tabs).toHaveText(['Notes', 'Highlights✕', 'Dictionary✕']);
  await expect(page.locator('#side-tabs [aria-selected="true"]')).toContainText('Dictionary');
  await expect(page.locator('#notes-panel')).toBeHidden();
  await page.click('#side-tabs [data-panel="notes-panel"]');
  await expect(page.locator('#notes-panel')).toBeVisible();
  await expect(page.locator('#dictionary-panel')).toBeHidden();
  await page.click('#side-tabs [data-panel="hl-panel"]');
  await page.click('#side-tabs [data-panel="hl-panel"] .side-tab-x');
  await expect(tabs).toHaveText(['Notes', 'Dictionary✕']);
  await expect(page.locator('#side-tabs [aria-selected="true"]')).toHaveText('Notes');   // most recently used
  await page.evaluate(() => closeNotesPanel());
  await expect(tabs).toHaveCount(0);
  await expect(page.locator('#dictionary-panel')).toBeVisible();   // back to its normal place
});

test.describe('phones', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('notes open full screen with no divider or tabs', async ({ reader: page }) => {
    await page.evaluate(() => openNotesPanel());
    await expect(page.locator('body')).not.toHaveClass(/notes-split/);
    expect(await box(page, '#notes-panel')).toEqual({ left: 0, right: 390 });
    await expect(page.locator('#notes-split-handle')).toBeHidden();
  });
});
