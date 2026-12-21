import { test, expect } from '../fixtures.js';

test('reader opens a chapter and signs in anonymously', async ({ reader: page, supa }) => {
  await expect(page.locator('.verse-block[data-verse]')).toHaveCount(36);   // John 3 (KJV)
  await expect(page.locator('#v16 .verse-text')).toContainText('For God so loved the world');
  expect(supa.signups).toBe(1);
});

test('next chapter button moves to John 4', async ({ reader: page }) => {
  await page.evaluate(() => goChapter(1));
  await expect(page.locator('#v1 .verse-text')).toContainText('When therefore the Lord knew');
});
