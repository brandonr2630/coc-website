import { test, expect } from '../fixtures.js';
import { readFileSync } from 'node:fs';

const OLD_SESSION = [{ id: 'n1', title: 'Old sermon', date: 'December 13, 2026', translation: 'kjv', closed: false,
  intro: 'Opening<ul><li>point one</li></ul>',
  entries: [{ ref: 'John 3:16', text: 'For God so loved the world...', notes: 'Love is the <i>motive</i>' },
            { verses: [{ ref: 'Romans 5:8', text: 'But God commendeth...' }, { ref: 'Romans 5:9', text: 'Much more then...' }], notes: 'plain\nnote' }] }];

const blocks = page => page.evaluate(() => notesEditor.getJSON().content.map(n => n.type === 'scripture' ? 'scripture:' + n.attrs.ref : n.type));

test.describe('a browser with notes from before the editor change', () => {
  test.beforeEach(async ({ context }) => {
    await context.addInitScript(s => {
      if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('coc_notes_sessions', JSON.stringify(s)); }
    }, OLD_SESSION);
  });
test('old card-style notes convert to one document and keep a backup', async ({ reader: page }) => {
  await page.evaluate(() => openNotesPanel());
  await expect(page.locator('#notes-editor .ProseMirror')).toBeVisible();
  expect(await blocks(page)).toEqual(['paragraph', 'bulletList', 'scripture:John 3:16', 'paragraph', 'scripture:Romans 5:8–9', 'paragraph']);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('coc_notes_sessions'))[0]);
  expect(stored.v).toBe(2);
  expect(stored.legacy.entries).toHaveLength(2);
  expect(stored.doc).toBeTruthy();
});
});

test('Notes from the selection bar adds a scripture block; writing persists across reload', async ({ reader: page }) => {
  await page.click('#v16 .verse-num'); await page.click('#v17 .verse-num');
  await page.click('#selection-bar .sel-btn:has-text("Notes")');
  await expect(page.locator('#notes-editor .notes-scripture')).toHaveCount(1);
  await expect(page.locator('#notes-editor .notes-scripture-go')).toHaveText('John 3:16–17');
  await page.evaluate(() => notesEditor.commands.focus('end'));
  await page.click('#notes-fmt-toolbar [data-cmd="h2"]');
  await page.keyboard.type('Main point');
  await expect(page.locator('#notes-fmt-toolbar [data-cmd="h2"]')).toHaveClass(/active/);
  await page.evaluate(() => closeNotesPanel());                     // flushes the save
  await page.reload();
  await page.evaluate(() => openNotesPanel());
  await expect(page.locator('#notes-editor h2')).toHaveText('Main point');
});

test('search highlights matches; TXT export contains the document', async ({ reader: page }) => {
  await page.click('#v16 .verse-num');
  await page.click('#selection-bar .sel-btn:has-text("Notes")');
  await expect(page.locator('#notes-editor .notes-scripture')).toHaveCount(1);
  await page.evaluate(() => notesEditor.commands.focus('end'));
  await page.keyboard.type('God is love');
  await page.fill('#notes-search-input', 'love');
  await expect(page.locator('#notes-search-status')).toHaveText('2 matches');   // block + text
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('.notes-export-btn:has-text("TXT")')]);
  const txt = readFileSync(await download.path(), 'utf8');
  expect(txt).toContain('[ John 3:16  ·  KJV ]');
  expect(txt).toContain('God is love');
});

test('DOCX export downloads a Word file', async ({ reader: page }) => {
  await page.evaluate(() => openNotesPanel());
  await expect(page.locator('#notes-editor .ProseMirror')).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#notes-btn-docx')]);
  expect(readFileSync(await download.path()).subarray(0, 2).toString()).toBe('PK');
});
