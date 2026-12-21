import { test, expect, prepareContext, openReader, signInWithEmail } from '../fixtures.js';

const EMAIL = 'member@example.com';

// A second device: its own browser storage, the same (fake) Supabase account
async function secondDevice(browser, supa) {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } });
  await prepareContext(context, supa);
  const page = await context.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.errors = errors;
  await openReader(page);
  return page;
}

// Click into the document (as a person would) so no keystroke lands in the title box
async function typeAtEnd(page, text) {
  await page.locator('#notes-editor .ProseMirror').click();
  await page.keyboard.press('Control+End');
  await page.keyboard.type(text);
}

async function writeNotes(page, title, text) {
  await page.evaluate(() => openNotesPanel());
  await expect(page.locator('#notes-editor .ProseMirror')).toBeVisible();
  await page.fill('#notes-title', title);
  await typeAtEnd(page, text);
}
const syncStatus = page => page.locator('#notes-sync-status');
const openSessionTitles = async page => {
  await page.evaluate(() => openNotesSidebar());
  return page.locator('.notes-sidebar-item-title').allTextContents();
};
const pullNow = page => page.evaluate(() => { notesLastPull = 0; return notesSync({ pull: true }); });

test('signed in: notes upload, and appear on another device', async ({ reader: page, supa, browser }) => {
  supa.addAccount(EMAIL);
  await signInWithEmail(page, EMAIL);
  await writeNotes(page, 'Sermon on John 3', 'God so loved the world');
  await expect(syncStatus(page)).toHaveText('Synced');
  await expect.poll(() => supa.notes.map(n => n.title)).toEqual(['Sermon on John 3']);
  expect(JSON.stringify(supa.notes[0].doc)).toContain('God so loved the world');

  const other = await secondDevice(browser, supa);
  await signInWithEmail(other, EMAIL);
  await other.evaluate(() => openNotesPanel());
  await expect(syncStatus(other)).toHaveText('Synced');
  expect(await openSessionTitles(other)).toContain('Sermon on John 3');
  await other.locator('.notes-sidebar-item-title', { hasText: 'Sermon on John 3' }).click();
  await expect(other.locator('#notes-editor .ProseMirror')).toContainText('God so loved the world');
  expect(other.errors).toEqual([]);
  await other.context().close();
});

test('an edit on one device reaches the other; the newer edit wins', async ({ reader: page, supa, browser }) => {
  supa.addAccount(EMAIL);
  await signInWithEmail(page, EMAIL);
  await writeNotes(page, 'Shared', 'First line');
  await expect.poll(() => supa.notes.length).toBe(1);

  const other = await secondDevice(browser, supa);
  await signInWithEmail(other, EMAIL);
  await other.evaluate(() => openNotesPanel());
  await other.evaluate(() => openNotesSidebar());
  await other.locator('.notes-sidebar-item-title', { hasText: 'Shared' }).click();
  await typeAtEnd(other, ' and added on the tablet');
  await expect.poll(() => JSON.stringify(supa.notes[0].doc)).toContain('added on the tablet');

  await pullNow(page);                                  // what reopening Notes or returning to the tab does
  await expect(page.locator('#notes-editor .ProseMirror')).toContainText('First line and added on the tablet');
  expect(other.errors).toEqual([]);
  await other.context().close();
});

test('notes written while signed out join the account; signing out takes them off the device', async ({ reader: page, supa }) => {
  supa.addAccount(EMAIL);
  await writeNotes(page, 'Before signing in', 'Written anonymously');
  await expect(syncStatus(page)).toHaveText('On this device · Sign in to sync');
  expect(supa.writes.filter(w => w.table === 'notes_sessions')).toEqual([]);     // nothing uploads while anonymous

  await signInWithEmail(page, EMAIL);
  await expect.poll(() => supa.notes.map(n => n.title)).toEqual(['Before signing in']);

  await page.evaluate(() => signOut());
  await expect(page.locator('#auth-status-row')).toHaveText('Browsing anonymously');
  const left = await page.evaluate(() => JSON.parse(localStorage.getItem('coc_notes_sessions')).filter(s => s.title));
  expect(left).toEqual([]);                                                        // nothing readable left on a shared computer
  await expect(page.locator('#notes-editor .ProseMirror')).not.toContainText('Written anonymously');

  await signInWithEmail(page, EMAIL);
  await page.evaluate(() => openNotesPanel());
  await expect.poll(async () => (await openSessionTitles(page)).includes('Before signing in')).toBe(true);
});

test('deleting a session deletes it on the other device too', async ({ reader: page, supa, browser }) => {
  supa.addAccount(EMAIL);
  await signInWithEmail(page, EMAIL);
  await writeNotes(page, 'To be deleted', 'temporary');
  await expect.poll(() => supa.notes.length).toBe(1);
  const other = await secondDevice(browser, supa);
  await signInWithEmail(other, EMAIL);
  await other.evaluate(() => openNotesPanel());
  await expect.poll(async () => (await openSessionTitles(other)).includes('To be deleted')).toBe(true);

  page.once('dialog', d => d.accept());
  const id = await page.evaluate(() => notesSession.id);
  await page.evaluate(id => deleteNotesSession(id), id);
  await expect.poll(() => supa.notes.find(n => n.id === id)?.deleted).toBe(true);
  await pullNow(other);
  expect(await openSessionTitles(other)).not.toContain('To be deleted');
  expect(other.errors).toEqual([]);
  await other.context().close();
});

test('before the notes table exists, notes still work on the device and say so', async ({ reader: page, supa }) => {
  supa.missingTables.add('notes_sessions');
  supa.addAccount(EMAIL);
  await signInWithEmail(page, EMAIL);
  await writeNotes(page, 'Offline only', 'still saved here');
  await expect(syncStatus(page)).toHaveText('Sync unavailable');
  await page.evaluate(() => closeNotesPanel());
  await page.reload();
  await page.evaluate(() => openNotesPanel());
  await expect(page.locator('#notes-editor .ProseMirror')).toContainText('still saved here');
});
