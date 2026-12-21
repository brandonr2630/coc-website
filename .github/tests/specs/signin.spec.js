import { test, expect } from '../fixtures.js';

const highlight = async (page, verse, color = 'yellow') => {
  await page.click(`#v${verse} .verse-num`);
  await page.click('#selection-bar .sel-btn:has-text("Highlight")');
  await page.click(`#hl-swatches .hl-swatch[data-color="${color}"]`);
  await page.mouse.click(5, 300);                                    // close the picker
};

const signInWithEmail = async (page, email) => {
  await page.evaluate(() => openAuthModal('signin'));
  await page.fill('#auth-email', email);
  await page.fill('#auth-password', 'correct horse');
  await page.click('.auth-btn-primary:has-text("Sign in")');
};

test('highlights made before signing in are kept, and the account wins on the same verse', async ({ reader: page, supa }) => {
  const account = supa.addAccount('member@example.com');
  supa.rows.push({ id: 'existing', user_id: account.id, book: 'John', chapter: 3, verse: 17, color: 'green', style: 'highlight' });

  await highlight(page, 16, 'yellow');
  await highlight(page, 17, 'pink');
  await expect.poll(() => supa.rows.filter(r => r.user_id !== account.id).length).toBe(2);

  await signInWithEmail(page, 'member@example.com');
  await expect(page.locator('#auth-status-row')).toHaveText('member@example.com');
  await expect(page.locator('#auth-toast')).toContainText('Kept 1 highlight from before you signed in');
  await expect(page.locator('#v16')).toHaveClass(/hl-yellow/);       // carried over
  await expect(page.locator('#v17')).toHaveClass(/hl-green/);        // the account's own highlight wins
  expect(supa.rows.filter(r => r.user_id === account.id).map(r => `${r.verse}:${r.color}`).sort()).toEqual(['16:yellow', '17:green']);
  expect(await page.evaluate(() => localStorage.getItem('coc_hl_carry'))).toBeNull();

  await page.reload();                                               // nothing is added twice
  await expect(page.locator('#v16')).toHaveClass(/hl-yellow/);
  expect(supa.rows.filter(r => r.user_id === account.id)).toHaveLength(2);
});

test('Google sign-in keeps a copy of the highlights before leaving the page', async ({ reader: page }) => {
  await highlight(page, 16);
  await page.evaluate(() => { supa.auth.signInWithOAuth = async () => ({}); });   // stay on the page
  await page.evaluate(() => signInWithGoogle());
  const carry = await page.evaluate(() => JSON.parse(localStorage.getItem('coc_hl_carry')));
  expect(carry.rows).toEqual([expect.objectContaining({ book: 'John', chapter: 3, verse: 16, color: 'yellow' })]);
});

test('the first highlight without an account offers sign-in, once', async ({ reader: page }) => {
  await expect(page.locator('#signin-nudge')).toBeHidden();
  await highlight(page, 16);
  await expect(page.locator('#signin-nudge')).toBeVisible();
  await expect(page.locator('#signin-nudge')).toContainText('Highlight saved on this device');
  await page.click('#signin-nudge .signin-nudge-btn');
  await expect(page.locator('#signin-nudge')).toBeHidden();
  await expect(page.locator('#auth-modal-overlay')).toHaveClass(/open/);
  await page.evaluate(() => closeAuthModal());
  await highlight(page, 17);
  await expect(page.locator('#signin-nudge')).toBeHidden();
});
