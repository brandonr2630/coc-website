// COC Bible Reader — study tools: notes (Tiptap), My Highlights panel, atlas, side-by-side layout
// and tabs. Classic script loaded after js/reader.js; moved out of the page unchanged in session 37.

  // ── NOTES ─────────────────────────────────────────────────────────────────

  // ── NOTES (Tiptap editor) ───────────────────────────────────────────────
  // One document per session, stored as Tiptap JSON in session.doc (v: 2). The editor bundle
  // (built by .github/scripts/tiptap/build.sh) loads the first time Notes opens.
  // Sessions from the old card layout (intro + entries[]) are converted on first open; the
  // originals are kept in session.legacy so nothing is lost.
  const NOTES_KEY  = 'coc_notes_sessions';
  const TIPTAP_SRC = '/tiptap-3.35.3.min.js';
  let notesSession  = null;
  let notesSaveTimer = null;
  let notesSidebarVisible = false;
  let notesEditor = null;            // editor for notesSession, created on first open
  let notesEditorSessionId = null;
  let notesEditorPromise = null;
  let tiptapPromise = null;
  let notesSearchQuery = '';
  let notesSearchCount = 0;

  function notesAll() {
    try { return JSON.parse(lsGet(NOTES_KEY) || '[]'); } catch (e) { return []; }
  }

  function notesInit() {
    const all = notesAll();
    const open = all.find(s => !s.closed && notesVisible(s));
    notesSession = open || notesNewObj();
    notesMigrate(notesSession);
    if (!open) { all.unshift(notesSession); lsSet(NOTES_KEY, JSON.stringify(all)); }
  }

  function notesNewObj() {
    return { id: 'n' + Date.now(), title: '', date: todayDate(), translation: currentTranslation,
             closed: false, v: 2, doc: { type: 'doc', content: [{ type: 'paragraph' }] },
             owner: notesRealUserId(), updatedAt: Date.now() };
  }

  // ── Scripture blocks ──
  function notesParseRef(ref) {
    const m = String(ref || '').match(/^(.*\S)\s+(\d+):(\d+)/);
    return m ? { book: m[1], chapter: +m[2], verse: +m[3] } : null;
  }

  // Attributes of a scripture block for verses of the current chapter
  function notesScriptureAttrs(verseNums) {
    const nums = verseNums.slice().sort((a, b) => a - b);
    const verses = nums.map(n => ({ n, t: getVerseText(n) || '' }));
    const ref = formatGroupRef(nums.map(n => ({ ref: `${currentBook.name} ${currentChapter}:${n}` })));
    return { ref, book: currentBook.name, chapter: currentChapter,
             tr: TRANSLATION_ABBR[currentTranslation] || String(currentTranslation).toUpperCase(), verses };
  }

  function notesAttr(s) { return notesEsc(s == null ? '' : String(s)); }

  // HTML form of a scripture block, used only to convert old sessions (parsed by the editor)
  function notesScriptureHtml(a) {
    return `<div data-scripture="" data-ref="${notesAttr(a.ref)}" data-tr="${notesAttr(a.tr)}" data-book="${notesAttr(a.book)}"` +
      ` data-chapter="${notesAttr(a.chapter)}" data-verses="${notesAttr(JSON.stringify(a.verses || []))}"></div>`;
  }

  function notesMigrate(s) {
    if (!s || s.v === 2) return;
    const tr = TRANSLATION_ABBR[s.translation] || String(s.translation || '').toUpperCase();
    let html = s.intro || '';
    (s.entries || []).forEach(e => {
      const list = e.verses ? e.verses : [{ ref: e.ref, text: e.text }];
      const first = notesParseRef(list[0] && list[0].ref) || {};
      const verses = list.map(v => ({ n: (notesParseRef(v.ref) || {}).verse || '', t: v.text || '' }));
      html += notesScriptureHtml({ ref: e.verses ? formatGroupRef(e.verses) : e.ref, tr, book: first.book || '',
                                   chapter: first.chapter || '', verses });
      html += notesToHtml(e.notes) ? (/^\s*</.test(notesToHtml(e.notes)) ? notesToHtml(e.notes) : `<p>${notesToHtml(e.notes)}</p>`) : '<p></p>';
    });
    s.legacy = { intro: s.intro || '', entries: s.entries || [] };
    delete s.intro; delete s.entries;
    s.migrateHtml = html || '<p></p>';
    s.v = 2;
  }

  function notesToHtml(notes) {
    if (!notes) return '';
    if (/<[a-z][\s\S]*>/i.test(notes)) return notes;
    return notes.split('\n').map(l => notesEsc(l)).join('<br>');
  }

  // Scripture blocks in a session, whether or not it has been opened in the editor yet
  function notesSessionScriptures(s) {
    if (s.doc) {
      const found = [];
      const walk = n => { if (n.type === 'scripture') found.push(n.attrs || {}); (n.content || []).forEach(walk); };
      walk(s.doc);
      return found;
    }
    if (s.migrateHtml) {
      const div = document.createElement('div');
      div.innerHTML = s.migrateHtml;
      return [...div.querySelectorAll('[data-scripture]')].map(el => {
        let verses = []; try { verses = JSON.parse(el.getAttribute('data-verses') || '[]'); } catch (e) {}
        return { ref: el.getAttribute('data-ref'), book: el.getAttribute('data-book'), verses };
      });
    }
    return (s.entries || []).map(e => ({ ref: e.ref || formatGroupRef(e.verses || []),
      book: (notesParseRef(e.ref || (e.verses && e.verses[0] && e.verses[0].ref)) || {}).book, verses: e.verses || [e] }));
  }

  // ── Editor ──
  function loadTiptap() {
    if (window.Tiptap) return Promise.resolve(window.Tiptap);
    if (!tiptapPromise) {
      tiptapPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = TIPTAP_SRC;
        s.onload = () => window.Tiptap ? resolve(window.Tiptap) : reject(new Error('Tiptap missing'));
        s.onerror = () => { tiptapPromise = null; s.remove(); reject(new Error('Tiptap failed to load')); };
        document.head.appendChild(s);
      });
    }
    return tiptapPromise;
  }

  function notesScriptureNode(T) {
    const dataAttr = (name, parse) => ({
      default: name === 'verses' ? [] : '',
      parseHTML: el => parse(el.getAttribute('data-' + name)),
      renderHTML: attrs => ({ ['data-' + name]: name === 'verses' ? JSON.stringify(attrs.verses || []) : attrs[name] }),
    });
    const str = v => v || '';
    return T.Node.create({
      name: 'scripture', group: 'block', atom: true, draggable: true, selectable: true,
      addAttributes() {
        return {
          ref: dataAttr('ref', str), tr: dataAttr('tr', str), book: dataAttr('book', str),
          chapter: dataAttr('chapter', v => (v ? +v || '' : '')),
          verses: dataAttr('verses', v => { try { return JSON.parse(v || '[]'); } catch (e) { return []; } }),
        };
      },
      parseHTML() { return [{ tag: 'div[data-scripture]' }]; },
      // Used by getHTML() (PDF export, copy): a readable block carrying its data attributes
      renderHTML({ node, HTMLAttributes }) {
        const multi = node.attrs.verses.length > 1;
        return ['div', T.mergeAttributes(HTMLAttributes, { 'data-scripture': '', class: 'notes-scripture' }),
          ['div', { class: 'notes-scripture-ref' }, node.attrs.ref + (node.attrs.tr ? '  ·  ' + node.attrs.tr : '')],
          ['div', { class: 'notes-scripture-text' },
            node.attrs.verses.map(v => (multi ? v.n + ' ' : '') + v.t).join('  ')]];
      },
      addNodeView() {
        return ({ node, getPos, editor }) => {
          const dom = document.createElement('div');
          dom.className = 'notes-scripture';
          dom.contentEditable = 'false';
          const head = document.createElement('div');
          head.className = 'notes-scripture-ref';
          const ref = document.createElement('button');
          ref.type = 'button';
          ref.className = 'notes-scripture-go';
          ref.textContent = node.attrs.ref;
          ref.title = 'Open ' + node.attrs.ref + ' in the reader';
          ref.addEventListener('click', e => { e.preventDefault(); notesGoToScripture(node.attrs); });
          const tr = document.createElement('span');
          tr.className = 'notes-scripture-tr';
          tr.textContent = node.attrs.tr || '';
          const rm = document.createElement('button');
          rm.type = 'button';
          rm.className = 'notes-scripture-rm';
          rm.textContent = '✕';
          rm.title = 'Remove this passage';
          rm.setAttribute('aria-label', 'Remove ' + node.attrs.ref);
          rm.addEventListener('click', e => {
            e.preventDefault();
            const pos = getPos();
            if (typeof pos === 'number') editor.chain().focus().deleteRange({ from: pos, to: pos + node.nodeSize }).run();
          });
          head.append(ref, tr, rm);
          const body = document.createElement('div');
          body.className = 'notes-scripture-text';
          const multi = node.attrs.verses.length > 1;
          node.attrs.verses.forEach((v, i) => {
            if (i) body.append(' ');
            if (multi || v.n) {
              const sup = document.createElement('sup');
              sup.textContent = v.n;
              body.append(sup);
            }
            body.append(v.t);
          });
          dom.append(head, body);
          return { dom };
        };
      },
    });
  }

  // Search: highlight matches in place (text, and whole scripture blocks whose verses match)
  function notesSearchExtension(T) {
    const key = new T.PluginKey('notesSearch');
    return T.Extension.create({
      name: 'notesSearch',
      addProseMirrorPlugins() {
        return [new T.Plugin({ key, props: { decorations(state) {
          const q = notesSearchQuery;
          if (!q) { notesSearchCount = 0; return T.DecorationSet.empty; }
          const decos = []; let count = 0;
          state.doc.descendants((node, pos) => {
            if (node.type.name === 'scripture') {
              const hay = (node.attrs.ref + ' ' + node.attrs.verses.map(v => v.t).join(' ')).toLowerCase();
              if (hay.includes(q)) { decos.push(T.Decoration.node(pos, pos + node.nodeSize, { class: 'notes-search-hit' })); count++; }
              return false;
            }
            if (node.isText) {
              const t = node.text.toLowerCase();
              for (let i = t.indexOf(q); i !== -1; i = t.indexOf(q, i + q.length)) {
                decos.push(T.Decoration.inline(pos + i, pos + i + q.length, { class: 'notes-search-highlight' }));
                count++;
              }
            }
          });
          notesSearchCount = count;
          return T.DecorationSet.create(state.doc, decos);
        } } })];
      },
    });
  }

  function notesExtensions(T) {
    return [
      T.StarterKit.configure({ heading: { levels: [2, 3] }, code: false, codeBlock: false, link: false }),
      T.Highlight,
      T.Placeholder.configure({ placeholder: 'Write your notes… To quote scripture, select verses in the reader and tap Notes.' }),
      notesScriptureNode(T),
      notesSearchExtension(T),
    ];
  }

  function notesEnsureEditor() {
    if (notesEditor && notesEditorSessionId === notesSession.id) return Promise.resolve(notesEditor);
    if (notesEditorPromise) return notesEditorPromise;
    const host = document.getElementById('notes-editor');
    notesEditorPromise = loadTiptap().then(T => {
      if (notesEditor) { notesFlushSave(); notesEditor.destroy(); notesEditor = null; }
      host.innerHTML = '';
      const session = notesSession;
      notesEditor = new T.Editor({
        element: host,
        extensions: notesExtensions(T),
        content: session.doc || session.migrateHtml || '',
        onUpdate: () => notesScheduleSave(),
        onTransaction: () => notesSyncToolbar(),
      });
      notesEditorSessionId = session.id;
      if (!session.doc) { // converted old session: store the editor's document from now on
        session.doc = notesEditor.getJSON();
        delete session.migrateHtml;
        notesSave();
      }
      notesSyncToolbar();
      return notesEditor;
    }).catch(err => {
      console.error('[notes] editor failed to load', err);
      host.innerHTML = '<div class="notes-empty">The notes editor could not load. Check your connection and open Notes again.</div>';
      return null;
    }).finally(() => { notesEditorPromise = null; });
    return notesEditorPromise;
  }

  function notesScheduleSave() {
    clearTimeout(notesSaveTimer);
    notesSaveTimer = setTimeout(notesFlushSave, 600);
  }

  // Copy the editor's document into the session and store it now
  function notesFlushSave() {
    clearTimeout(notesSaveTimer);
    notesSaveTimer = null;
    if (notesEditor && notesEditorSessionId === notesSession.id) {
      const doc = notesEditor.getJSON();
      if (JSON.stringify(doc) !== JSON.stringify(notesSession.doc)) { notesSession.doc = doc; notesTouch(notesSession); }
    }
    notesSave();
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') notesFlushSave(); });
  window.addEventListener('pagehide', () => notesFlushSave());

  // ── Toolbar ──
  const NOTES_CMDS = {
    bold:        { run: c => c.toggleBold(),               active: e => e.isActive('bold') },
    italic:      { run: c => c.toggleItalic(),             active: e => e.isActive('italic') },
    underline:   { run: c => c.toggleUnderline(),          active: e => e.isActive('underline') },
    highlight:   { run: c => c.toggleHighlight(),          active: e => e.isActive('highlight') },
    h2:          { run: c => c.toggleHeading({ level: 2 }), active: e => e.isActive('heading', { level: 2 }) },
    h3:          { run: c => c.toggleHeading({ level: 3 }), active: e => e.isActive('heading', { level: 3 }) },
    bulletList:  { run: c => c.toggleBulletList(),         active: e => e.isActive('bulletList') },
    orderedList: { run: c => c.toggleOrderedList(),        active: e => e.isActive('orderedList') },
    blockquote:  { run: c => c.toggleBlockquote(),         active: e => e.isActive('blockquote') },
    divider:     { run: c => c.setHorizontalRule() },
    undo:        { run: c => c.undo() },
    redo:        { run: c => c.redo() },
  };

  document.querySelectorAll('#notes-fmt-toolbar [data-cmd]').forEach(btn => {
    // mousedown + preventDefault keeps the editor's selection while the button is pressed
    btn.addEventListener('mousedown', e => e.preventDefault());
    btn.addEventListener('click', () => {
      const cmd = NOTES_CMDS[btn.dataset.cmd];
      if (cmd && notesEditor) cmd.run(notesEditor.chain().focus()).run();
    });
  });

  function notesSyncToolbar() {
    if (!notesEditor) return;
    document.querySelectorAll('#notes-fmt-toolbar [data-cmd]').forEach(btn => {
      const cmd = NOTES_CMDS[btn.dataset.cmd];
      const on = !!(cmd && cmd.active && cmd.active(notesEditor));
      btn.classList.toggle('active', on);
      if (cmd && cmd.active) btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  // ── Panel ──
  // ── Side by side (wide screens) ──
  const NOTES_SPLIT_KEY = 'coc_notes_split';  // saved notes share of the window width (0–1)
  const NOTES_SPLIT_DEFAULT = 0.42;
  const NOTES_MIN_W = 300, READER_MIN_W = 380;
  const notesSplitMQ = window.matchMedia('(min-width: 860px)');

  function notesClampWidth(px) {
    return Math.round(Math.max(NOTES_MIN_W, Math.min(window.innerWidth - READER_MIN_W, px)));
  }

  function notesSetWidth(px, persist) {
    const w = notesClampWidth(px);
    document.documentElement.style.setProperty('--notes-w', w + 'px');
    const handle = document.getElementById('notes-split-handle');
    handle.setAttribute('aria-valuenow', String(Math.round(w / window.innerWidth * 100)));
    if (persist) lsSet(NOTES_SPLIT_KEY, (w / window.innerWidth).toFixed(4));
  }

  // Switch between side-by-side and full-screen notes to suit the window
  function notesApplySplit() {
    const on = notesSplitMQ.matches && document.getElementById('notes-panel').classList.contains('visible');
    document.body.classList.toggle('notes-split', on);
    sideTabsRender();
    if (!on) { document.documentElement.style.removeProperty('--notes-w'); return; }
    const saved = parseFloat(lsGet(NOTES_SPLIT_KEY));
    notesSetWidth((saved > 0 && saved < 1 ? saved : NOTES_SPLIT_DEFAULT) * window.innerWidth, false);
  }
  notesSplitMQ.addEventListener('change', notesApplySplit);
  window.addEventListener('resize', () => { if (document.body.classList.contains('notes-split')) notesApplySplit(); });

  (function initNotesSplitHandle() {
    const handle = document.getElementById('notes-split-handle');
    handle.setAttribute('aria-valuemin', '0');
    handle.setAttribute('aria-valuemax', '100');
    handle.addEventListener('pointerdown', e => {
      if (!document.body.classList.contains('notes-split')) return;
      e.preventDefault();
      handle.setPointerCapture(e.pointerId);
      document.body.classList.add('notes-resizing');
      const move = ev => notesSetWidth(window.innerWidth - ev.clientX, false);
      const end = ev => {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', end);
        handle.removeEventListener('pointercancel', end);
        document.body.classList.remove('notes-resizing');
        notesSetWidth(window.innerWidth - ev.clientX, true);
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', end);
      handle.addEventListener('pointercancel', end);
    });
    handle.addEventListener('dblclick', () => notesSetWidth(NOTES_SPLIT_DEFAULT * window.innerWidth, true));
    handle.addEventListener('keydown', e => {
      const cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--notes-w')) || 0;
      const step = e.shiftKey ? 80 : 24;
      // The divider moves with the arrow: left widens the notes, right narrows them
      const next = { ArrowLeft: cur + step, ArrowRight: cur - step, Home: window.innerWidth, End: 0 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      notesSetWidth(next, true);
    });
  })();

  // ── Tabs: study panels share the notes column while notes are side by side ──
  // Driven by each panel's `visible` class (MutationObserver), so the panels' own open/close
  // functions stay unchanged. Opening a panel adds its tab and switches to it; closing it
  // falls back to the most recently used open tab.
  const SIDE_TABS = [
    { id: 'notes-panel',      label: 'Notes' },
    { id: 'hl-panel',         label: 'Highlights',       close: () => closeHighlightsPanel() },
    { id: 'dictionary-panel', label: 'Dictionary',       close: () => closeDictionaryPanel() },
    { id: 'strongs-panel',    label: 'Word study',       close: () => closeStrongsPanel() },
    { id: 'xref-panel',       label: 'Cross-references', close: () => closeXrefPanel() },
    { id: 'search-panel',     label: 'Search',           close: () => closeSearchPanel() },
    { id: 'atlas-panel',      label: 'Atlas',            close: () => closeAtlasPanel() },
  ];
  let sideTabActive = 'notes-panel';
  let sideTabRecent = ['notes-panel'];   // most recent first

  function sideTabsOn() { return document.body.classList.contains('notes-split'); }
  function sideTabOpen(id) { const el = document.getElementById(id); return !!el && el.classList.contains('visible'); }

  function sideTabsRender() {
    const bar = document.getElementById('side-tabs');
    const on = sideTabsOn();
    if (on && !sideTabOpen(sideTabActive)) sideTabActive = sideTabRecent.find(sideTabOpen) || 'notes-panel';
    SIDE_TABS.forEach(t => {
      const el = document.getElementById(t.id);
      if (!el) return;
      const tabbed = on && t.id !== 'notes-panel' && sideTabOpen(t.id);
      el.classList.toggle('side-tabbed', tabbed);
      el.classList.toggle('side-tab-hidden', on && sideTabOpen(t.id) && t.id !== sideTabActive);
    });
    if (!on) { bar.innerHTML = ''; return; }
    bar.innerHTML = '';
    SIDE_TABS.filter(t => sideTabOpen(t.id)).forEach(t => {
      const tab = document.createElement('div');
      tab.className = 'side-tab';
      tab.dataset.panel = t.id;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', t.id === sideTabActive ? 'true' : 'false');
      tab.setAttribute('aria-controls', t.id);
      tab.tabIndex = t.id === sideTabActive ? 0 : -1;
      tab.append(t.label);
      tab.addEventListener('click', () => sideTabActivate(t.id));
      tab.addEventListener('keydown', e => {
        const tabs = [...bar.querySelectorAll('.side-tab')];
        const i = tabs.indexOf(tab);
        const j = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sideTabActivate(t.id); }
        else if (j !== undefined && tabs[(j + tabs.length) % tabs.length]) {
          e.preventDefault(); const next = tabs[(j + tabs.length) % tabs.length];
          sideTabActivate(next.dataset.panel); bar.querySelector(`[data-panel="${next.dataset.panel}"]`)?.focus();
        }
      });
      if (t.close) {
        const x = document.createElement('button');
        x.type = 'button';
        x.className = 'side-tab-x';
        x.textContent = '✕';
        x.title = 'Close ' + t.label;
        x.setAttribute('aria-label', 'Close ' + t.label);
        x.addEventListener('click', e => { e.stopPropagation(); t.close(); });
        tab.append(x);
      }
      bar.appendChild(tab);
    });
  }

  function sideTabActivate(id) {
    sideTabActive = id;
    sideTabRecent = [id, ...sideTabRecent.filter(x => x !== id)];
    sideTabsRender();
    // The map measures its box: tell it the column it is now shown in
    if (id === 'atlas-panel' && typeof atlasInst !== 'undefined' && atlasInst) requestAnimationFrame(() => atlasInst._resize());
  }

  // Panels opening or closing (any code path) add or drop their tab. Only a change of the
  // `visible` class counts: the tab classes this code toggles must not feed back into it.
  SIDE_TABS.forEach(t => {
    const el = document.getElementById(t.id);
    if (!el) return;
    let wasOpen = el.classList.contains('visible');
    new MutationObserver(() => {
      const open = el.classList.contains('visible');
      if (open === wasOpen) return;
      wasOpen = open;
      if (open && sideTabsOn()) sideTabActivate(t.id);
      else sideTabsRender();
    }).observe(el, { attributes: true, attributeFilter: ['class'] });
  });

  // Re-opening a panel that is already open (another Strong's word, another dictionary entry,
  // Notes from the selection bar) does not change its class, so bring its tab forward here.
  [['openNotesPanel', 'notes-panel'], ['openHighlightsPanel', 'hl-panel'], ['openDictionaryPanel', 'dictionary-panel'],
   ['showStrongsPanel', 'strongs-panel'], ['openXrefPanel', 'xref-panel'], ['openSearchPanel', 'search-panel'],
   ['openAtlasPanel', 'atlas-panel']].forEach(([fn, id]) => {
    const orig = window[fn];
    if (typeof orig !== 'function') return;
    window[fn] = function (...args) {
      const result = orig.apply(this, args);
      const bringForward = () => { if (sideTabsOn() && sideTabOpen(id)) sideTabActivate(id); };
      if (result && typeof result.then === 'function') result.then(bringForward, () => {}); else bringForward();
      return result;
    };
  });

  function toggleNotesPanel() {
    document.getElementById('notes-panel').classList.contains('visible')
      ? closeNotesPanel() : openNotesPanel();
  }

  function openNotesPanel() {
    if (!notesSplitMQ.matches) closeStrongsPanel();
    const panel = document.getElementById('notes-panel');
    panel.classList.add('visible');
    document.body.classList.add('notes-open');
    document.getElementById('btn-notes').classList.add('active');
    notesApplySplit();
    renderNotesPanel();
    notesSyncSoon();
  }

  function closeNotesPanel() {
    notesFlushSave();
    document.getElementById('notes-panel').classList.remove('visible');
    document.body.classList.remove('notes-open');
    document.getElementById('btn-notes').classList.remove('active');
    closeNotesSidebar();
    notesApplySplit();
  }

  function renderNotesPanel() {
    document.getElementById('notes-title').value = notesSession.title || '';
    document.getElementById('notes-date').textContent = notesSession.date;
    return notesEnsureEditor().then(() => notesFilterEntries(notesSearchQuery));
  }

  // Close Notes and show a quoted passage in the reader
  function notesGoToScripture(a) {
    const book = BOOKS.find(b => b.name === a.book);
    if (!book || !a.chapter) return;
    if (!document.body.classList.contains('notes-split')) closeNotesPanel();
    currentBook = book;
    currentChapter = +a.chapter;
    if (book.testament !== currentTestament) setTestamentSilent(book.testament);
    highlightVerse = (a.verses && a.verses[0] && +a.verses[0].n) || null;
    syncDropdowns();
    renderPassage();
  }

  // ── Search ──
  function notesFilterEntries(query) {
    notesSearchQuery = String(query || '').toLowerCase().trim();
    const input = document.getElementById('notes-search-input');
    if (!notesSearchQuery && input) input.value = '';
    if (notesEditor) notesEditor.view.dispatch(notesEditor.state.tr.setMeta('notesSearch', notesSearchQuery));
    const status = document.getElementById('notes-search-status');
    status.textContent = notesSearchQuery ? `${notesSearchCount} match${notesSearchCount === 1 ? '' : 'es'}` : '';
    if (notesSearchQuery && notesSearchCount) {
      const first = document.querySelector('#notes-editor .notes-search-highlight, #notes-editor .notes-search-hit');
      if (first) first.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  // ── Sessions sidebar ──
  function toggleNotesSidebar() {
    if (notesSidebarVisible) closeNotesSidebar();
    else openNotesSidebar();
  }

  function openNotesSidebar() {
    notesFlushSave();
    document.getElementById('notes-sessions-sidebar').classList.add('visible');
    document.body.classList.add('notes-sidebar-open');
    document.getElementById('notes-sidebar-toggle').classList.add('active');
    notesSidebarVisible = true;
    renderNotesSidebar();
  }

  function closeNotesSidebar() {
    document.getElementById('notes-sessions-sidebar').classList.remove('visible');
    document.body.classList.remove('notes-sidebar-open');
    document.getElementById('notes-sidebar-toggle').classList.remove('active');
    notesSidebarVisible = false;
  }

  function renderNotesSidebar() {
    const list = document.getElementById('notes-sidebar-list');
    const allSessions = notesAll().filter(notesVisible);
    if (!allSessions.length) {
      list.innerHTML = '<div class="notes-empty">No sessions yet</div>';
      return;
    }
    list.innerHTML = '';
    allSessions.forEach(session => {
      const item = document.createElement('div');
      item.className = `notes-sidebar-item ${session.id === notesSession.id ? 'active' : ''}`;
      item.onclick = () => loadNotesSession(session.id);
      const scriptures = notesSessionScriptures(session);
      const verseCount = scriptures.reduce((n, s) => n + Math.max(1, (s.verses || []).length), 0);
      const bookCount = new Set(scriptures.map(s => s.book || (notesParseRef(s.ref) || {}).book).filter(Boolean)).size;
      item.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div style="flex: 1;">
            <div class="notes-sidebar-item-title">${notesEsc(session.title || '(Untitled)')}</div>
            <div class="notes-sidebar-item-meta">
              <span>${verseCount} verse${verseCount !== 1 ? 's' : ''}</span>
              <span>${bookCount} book${bookCount !== 1 ? 's' : ''}</span>
              <span>${notesEsc(session.date || '')}</span>
            </div>
          </div>
          <button class="notes-sidebar-delete-btn" data-id="${notesAttr(session.id)}" title="Delete session">✕</button>
        </div>`;
      item.querySelector('.notes-sidebar-delete-btn').addEventListener('click', e => {
        e.stopPropagation(); deleteNotesSession(session.id);
      });
      list.appendChild(item);
    });
  }

  function notesSwitchTo(session) {
    notesMigrate(session);
    notesSession = session;
    notesSession.closed = false;
    notesSave();
    notesFilterEntries('');
    return renderNotesPanel();
  }

  function loadNotesSession(sessionId) {
    notesFlushSave();
    const found = notesAll().find(s => s.id === sessionId);
    if (!found) return;
    notesSwitchTo(found).then(() => {
      renderNotesSidebar();
      if (window.innerWidth <= 860) closeNotesSidebar();
      showToast(`Loaded: ${notesSession.title || '(Untitled)'}`);
    });
  }

  function deleteNotesSession(sessionId) {
    if (!confirm('Delete this session? This cannot be undone.')) return;
    notesFlushSave();
    const allSessions = notesAll();
    const index = allSessions.findIndex(s => s.id === sessionId);
    if (index < 0) return;
    const deletedTitle = allSessions[index].title || '(Untitled)';
    const gone = allSessions[index];
    // A session already in the account stays as a tombstone until the deletion has reached the server
    if (gone.owner && gone.syncedAt) allSessions[index] = { id: gone.id, owner: gone.owner, deleted: true, updatedAt: Date.now() };
    else allSessions.splice(index, 1);
    let next = allSessions.find(s => !s.deleted && notesVisible(s));
    if (!next) { next = notesNewObj(); allSessions.unshift(next); }
    lsSet(NOTES_KEY, JSON.stringify(allSessions));
    notesPushSoon();
    const done = () => { renderNotesSidebar(); showToast(`Deleted: ${deletedTitle}`); };
    if (notesSession.id === sessionId) notesSwitchTo(next).then(done);
    else done();
  }

  function notesUpdateTitle(val) {
    notesSession.title = val;
    notesTouch(notesSession);
    notesScheduleSave();
  }

  function notesSave() {
    try {
      const all = notesAll();
      const i = all.findIndex(s => s.id === notesSession.id);
      if (i >= 0) all[i] = notesSession; else all.unshift(notesSession);
      if (!lsSet(NOTES_KEY, JSON.stringify(all))) showToast('Notes could not be saved: browser storage is full or blocked');
    } catch (e) { console.error('[notes] save failed', e); }
    notesPushSoon();
  }

  // ── Sync with the signed-in account (table notes_sessions; SQL in .github/sql/) ──
  // The device copy (localStorage) stays the working copy: the editor never waits for the network.
  // Each session carries owner (the account it belongs to; none = made while signed out),
  // updatedAt (last edit) and syncedAt (last upload). Last edit wins per session. Which session is
  // open stays per device. Notes made while signed out are adopted by the account at sign-in; at
  // sign-out the account's uploaded notes leave the device.
  const NOTES_TABLE = 'notes_sessions';
  const NOTES_OWNER_HINT = 'coc_notes_owner';   // last signed-in account, so its notes show before auth answers
  let notesSyncState = 'local';
  let notesPushTimer = null, notesRetryTimer = null, notesLastPull = 0, notesSyncing = null;

  function notesRealUserId() {
    if (currentAuthUser) return isAnonUser(currentAuthUser) ? null : currentAuthUser.id;
    return lsGet(NOTES_OWNER_HINT) || null;         // auth not answered yet
  }
  function notesVisible(s) { return !s.deleted && (!s.owner || s.owner === notesRealUserId()); }
  function notesTouch(s) { s.updatedAt = Date.now(); }
  function notesDirty(s) { return !s.syncedAt || (s.updatedAt || 0) > s.syncedAt; }
  function notesIsEmpty(s) {
    if (s.deleted || s.title) return false;
    if (s.migrateHtml) return !s.migrateHtml.replace(/<[^>]*>/g, '').trim() && !/data-scripture/.test(s.migrateHtml);
    const walk = n => n.type === 'scripture' || (n.type === 'text' && n.text.trim()) || (n.content || []).some(walk);
    return !s.doc || !walk(s.doc);
  }

  function notesSetSyncState(state) {
    notesSyncState = state;
    const el = document.getElementById('notes-sync-status');
    if (!el) return;
    const text = { local: 'On this device · Sign in to sync', syncing: 'Syncing…', synced: 'Synced',
                   error: 'Not synced · will retry', unavailable: 'Sync unavailable' }[state];
    el.textContent = text;
    el.dataset.state = state;
    el.title = state === 'unavailable' ? 'Notes are saved on this device. Syncing needs the notes table in Supabase (see .github/sql/notes_sessions.sql).' : '';
  }

  function notesPushSoon() {
    if (!notesRealUserId() || !currentAuthUser) return;
    clearTimeout(notesPushTimer);
    notesPushTimer = setTimeout(() => notesSync({ pull: false }), 2500);
  }
  function notesSyncSoon() {
    if (!currentAuthUser || isAnonUser(currentAuthUser)) { notesSetSyncState('local'); return; }
    if (Date.now() - notesLastPull > 30000) notesSync({ pull: true });
  }

  // Old-format sessions hold HTML until first opened; the account needs the document JSON
  async function notesEnsureDoc(s) {
    notesMigrate(s);
    if (s.doc || !s.migrateHtml) return;
    const T = await loadTiptap();
    const ed = new T.Editor({ element: document.createElement('div'), extensions: notesExtensions(T), content: s.migrateHtml });
    s.doc = ed.getJSON();
    ed.destroy();
    delete s.migrateHtml;
  }

  function notesToRow(s, uid) {
    return { user_id: uid, id: s.id, title: s.title || '', date: s.date || '', translation: s.translation || null,
             doc: s.deleted ? null : s.doc, deleted: !!s.deleted, updated_at: new Date(s.updatedAt || Date.now()).toISOString() };
  }

  // One run at a time; pull (optional) then push
  function notesSync({ pull }) {
    if (notesSyncing) return notesSyncing.then(() => pull ? notesSync({ pull }) : undefined);
    notesSyncing = notesSyncRun(pull).finally(() => { notesSyncing = null; });
    return notesSyncing;
  }

  async function notesSyncRun(pull) {
    const uid = currentAuthUser && !isAnonUser(currentAuthUser) ? currentAuthUser.id : null;
    if (!uid) { notesSetSyncState('local'); return; }
    clearTimeout(notesRetryTimer);
    notesSetSyncState('syncing');
    notesFlushSaveQuiet();
    try {
      if (pull) await notesPull(uid);
      await notesPush(uid);
      notesSetSyncState('synced');
    } catch (err) {
      const missing = err && (err.code === 'PGRST205' || err.code === '42P01' || /notes_sessions/.test(err.message || '') && /not find|does not exist/.test(err.message || ''));
      console.error('[notes] sync failed', err);
      notesSetSyncState(missing ? 'unavailable' : 'error');
      if (!missing) notesRetryTimer = setTimeout(() => notesSync({ pull: true }), 30000);
    }
  }

  // Save the editor to storage without scheduling another push (we are about to push)
  function notesFlushSaveQuiet() {
    clearTimeout(notesSaveTimer); notesSaveTimer = null;
    if (notesEditor && notesEditorSessionId === notesSession.id) {
      const doc = notesEditor.getJSON();
      if (JSON.stringify(doc) !== JSON.stringify(notesSession.doc)) { notesSession.doc = doc; notesTouch(notesSession); }
    }
    const all = notesAll();
    const i = all.findIndex(x => x.id === notesSession.id);
    if (i >= 0) all[i] = notesSession; else all.unshift(notesSession);
    lsSet(NOTES_KEY, JSON.stringify(all));
  }

  async function notesPull(uid) {
    const { data, error } = await hlRequest(() => supa.from(NOTES_TABLE).select('id,title,date,translation,doc,deleted,updated_at'));
    if (error) throw error;
    notesLastPull = Date.now();
    const all = notesAll();
    let current = null;
    for (const r of data || []) {
      const remoteAt = Date.parse(r.updated_at) || 0;
      const i = all.findIndex(x => x.id === r.id && x.owner === uid);
      const local = i >= 0 ? all[i] : null;
      if (local && (local.updatedAt || 0) >= remoteAt) continue;          // ours is as new or newer: push handles it
      if (r.deleted) {
        if (i >= 0) all.splice(i, 1);
        if (notesSession.id === r.id) current = 'deleted';
        continue;
      }
      const s = { id: r.id, owner: uid, title: r.title || '', date: r.date || '', translation: r.translation || currentTranslation,
                  v: 2, doc: r.doc, closed: local ? local.closed : true, updatedAt: remoteAt, syncedAt: remoteAt };
      if (i >= 0) all[i] = s; else all.push(s);
      if (notesSession.id === r.id) current = s;
    }
    lsSet(NOTES_KEY, JSON.stringify(all));
    if (current === 'deleted') {
      const next = all.find(x => !x.deleted && notesVisible(x)) || notesNewObj();
      await notesSwitchTo(next);
    } else if (current && !notesSaveTimer) {                              // never over unsaved typing
      notesSession = current;
      if (notesEditor && notesEditorSessionId === current.id) notesEditor.commands.setContent(current.doc, { emitUpdate: false });
      document.getElementById('notes-title').value = current.title || '';
    }
    if (notesSidebarVisible) renderNotesSidebar();
  }

  async function notesPush(uid) {
    const all = notesAll();
    const dirty = all.filter(x => x.owner === uid && notesDirty(x) && !notesIsEmpty(x));
    if (!dirty.length) return;
    for (const x of dirty) await notesEnsureDoc(x);
    const { error } = await hlRequest(() => supa.from(NOTES_TABLE).upsert(dirty.map(x => notesToRow(x, uid)), { onConflict: 'user_id,id' }));
    if (error) throw error;
    // Mark uploaded, unless edited again meanwhile; deleted tombstones can go now
    const fresh = notesAll();
    for (const d of dirty) {
      const k = fresh.findIndex(x => x.id === d.id && x.owner === uid);
      if (k < 0 || (fresh[k].updatedAt || 0) !== (d.updatedAt || 0)) continue;
      if (fresh[k].deleted) { fresh.splice(k, 1); continue; }
      fresh[k].syncedAt = d.updatedAt || Date.now();
      if (d.doc && !fresh[k].doc) { fresh[k].doc = d.doc; delete fresh[k].migrateHtml; }
      if (notesSession.id === d.id) { notesSession.syncedAt = fresh[k].syncedAt; if (!notesSession.doc) notesSession.doc = fresh[k].doc; }
    }
    lsSet(NOTES_KEY, JSON.stringify(fresh));
  }

  // Signed in: notes made on this device while signed out become the account's, then sync
  function notesOnSignedIn(user) {
    lsSet(NOTES_OWNER_HINT, user.id);
    const all = notesAll();
    let adopted = 0;
    all.forEach(x => { if (!x.owner && !x.deleted) { x.owner = user.id; adopted++; } });
    if (!notesSession.owner) notesSession.owner = user.id;
    lsSet(NOTES_KEY, JSON.stringify(all));
    if (!notesVisible(notesSession)) {
      const next = all.find(x => !x.closed && notesVisible(x)) || all.find(notesVisible);
      if (next) notesSwitchTo(next);
    }
    return notesSync({ pull: true });
  }

  // Before signing out: upload what is pending. After: remove the account's uploaded notes from
  // this device (anything not uploaded stays, hidden, until that account signs in here again)
  async function notesBeforeSignOut() { await notesSync({ pull: false }).catch(() => {}); }
  function notesAfterSignOut(uid) {
    lsRemove(NOTES_OWNER_HINT);
    const keep = notesAll().filter(x => !(x.owner === uid && !notesDirty(x)) || x.deleted && notesDirty(x));
    let next = keep.find(x => !x.closed && notesVisible(x));
    if (!next) { next = notesNewObj(); keep.unshift(next); }
    lsSet(NOTES_KEY, JSON.stringify(keep));
    notesSession = next;
    if (notesEditor) { notesEditor.destroy(); notesEditor = null; notesEditorSessionId = null; }
    if (document.getElementById('notes-panel').classList.contains('visible')) renderNotesPanel();
    notesSetSyncState('local');
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && document.getElementById('notes-panel').classList.contains('visible')) notesSyncSoon();
  });
  window.addEventListener('online', () => { if (notesSyncState === 'error') notesSync({ pull: true }); });

  // ── Adding scripture from the reader ──
  function notesAddScripture(verseNums) {
    const attrs = notesScriptureAttrs(verseNums);
    notesTouch(notesSession);
    const node = { type: 'scripture', attrs };
    if (notesEditor && notesEditorSessionId === notesSession.id) {
      const end = notesEditor.state.doc.content.size;
      notesEditor.chain().insertContentAt(end, [node, { type: 'paragraph' }]).run();
      notesFlushSave();
    } else if (notesSession.doc) {
      notesSession.doc.content = (notesSession.doc.content || []).concat([node, { type: 'paragraph' }]);
      notesSave();
    } else {
      notesSession.migrateHtml = (notesSession.migrateHtml || '') + notesScriptureHtml(attrs) + '<p></p>';
      notesSave();
    }
    showToast(`Added ${attrs.ref}`);
  }

  function addVerseToNotes(verseNum) {
    notesAddScripture([verseNum]);
    if (document.getElementById('notes-panel').classList.contains('visible')) notesScrollToEnd();
  }

  function notesScrollToEnd() {
    notesEnsureEditor().then(ed => {
      if (!ed) return;
      ed.commands.focus('end');
      const last = ed.view.dom.lastElementChild;
      if (last) last.scrollIntoView({ block: 'center' });
    });
  }

  function ctxAddToNotes() {
    if (ctxVerseNum !== null) addVerseToNotes(ctxVerseNum);
    hideVerseCtxMenu();
  }

function ctxShare() {
  if (ctxVerseNum === null) return;
  const verseNum = ctxVerseNum;
  hideVerseCtxMenu();
  const verseText = getVerseText(verseNum) || '';
  const abbr = TRANSLATION_ABBR[currentTranslation] || currentTranslation.toUpperCase();
  const ref = `${currentBook.name} ${currentChapter}:${verseNum} (${abbr})`;
  const shareText = `"${verseText}" — ${ref}`;
  const url = location.href.split('#')[0] + '#' + encodeURIComponent(currentBook.name) + '.' + currentChapter + '.' + verseNum;

  if (navigator.share) {
    navigator.share({ title: ref, text: shareText, url }).catch(() => {});
    return;
  }

  const overlay = document.getElementById('share-modal-overlay');
  document.getElementById('share-modal-ref').textContent = ref;
  document.getElementById('share-modal-preview').textContent = verseText;
  const copyBtn = document.getElementById('share-btn-copy');
  copyBtn.textContent = '📋 Copy to clipboard';
  copyBtn.classList.remove('copied');
  overlay.dataset.shareText = shareText;
  overlay.dataset.shareUrl = url;
  overlay.classList.add('visible');
}

function closeShareModal() {
  document.getElementById('share-modal-overlay').classList.remove('visible');
}

function shareToX() {
  const o = document.getElementById('share-modal-overlay');
  window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent(o.dataset.shareText) + '&url=' + encodeURIComponent(o.dataset.shareUrl), '_blank', 'noopener');
}

function shareToWhatsApp() {
  const o = document.getElementById('share-modal-overlay');
  window.open('https://wa.me/?text=' + encodeURIComponent(o.dataset.shareText + '\n' + o.dataset.shareUrl), '_blank', 'noopener');
}

function shareToFacebook() {
  const o = document.getElementById('share-modal-overlay');
  window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(o.dataset.shareUrl) + '&quote=' + encodeURIComponent(o.dataset.shareText), '_blank', 'noopener');
}

function shareCtxCopy() {
  const o = document.getElementById('share-modal-overlay');
  const full = o.dataset.shareText + '\n' + o.dataset.shareUrl;
  navigator.clipboard.writeText(full).catch(() => {
    const ta = document.createElement('textarea');
    ta.value = full; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); document.body.removeChild(ta);
  });
  const btn = document.getElementById('share-btn-copy');
  btn.textContent = '✓ Copied!';
  btn.classList.add('copied');
  setTimeout(() => { btn.textContent = '📋 Copy to clipboard'; btn.classList.remove('copied'); }, 2000);
}

  function formatGroupRef(verses) {
    if (verses.length === 1) return verses[0].ref;
    const nums = verses.map(v => parseInt(v.ref.match(/:(\d+)$/)[1]));
    const bookCh = verses[0].ref.replace(/:\d+$/, '');
    const isConsec = nums.every((n, i) => i === 0 || n === nums[i-1] + 1);
    return isConsec ? `${bookCh}:${nums[0]}–${nums[nums.length-1]}` : `${bookCh}:${nums.join(', ')}`;
  }

  function selectionAddToNotes() {
    const sorted = Array.from(selectedVerses).sort((a,b) => a-b);
    if (!sorted.length) return;
    notesAddScripture(sorted);
    clearSelection();
    openNotesPanel();
    notesScrollToEnd();
  }

  function startNewNotesSession() {
    if (!confirm('Start a new session? Your current notes are saved and can still be exported.')) return;
    notesFlushSave();
    notesSession.closed = true; notesSave();
    notesSwitchTo(notesNewObj()).then(() => {
      if (notesSidebarVisible) renderNotesSidebar();
      showToast('New session started');
      notesEditor && notesEditor.commands.focus();
    });
  }

  // ── NOTES EXPORT ─────────────────────────────────────────────────────────
  // All three read the session's Tiptap JSON

  function notesExportDoc() {
    notesFlushSave();
    return notesSession.doc || { type: 'doc', content: [] };
  }

  function notesInlineText(n) {
    return (n.content || []).map(c => c.type === 'text' ? c.text : c.type === 'hardBreak' ? '\n' : notesInlineText(c)).join('');
  }

  function notesDocToText(doc) {
    const out = [];
    const walk = (nodes, depth, quote) => (nodes || []).forEach(n => {
      const pad = '  '.repeat(depth) + (quote ? '> ' : '');
      switch (n.type) {
        case 'paragraph': out.push(pad + notesInlineText(n)); break;
        case 'heading': {
          const t = notesInlineText(n);
          out.push('', n.attrs && n.attrs.level === 2 ? t.toUpperCase() : t, n.attrs && n.attrs.level === 2 ? '─'.repeat(Math.min(50, t.length)) : '');
          break;
        }
        case 'bulletList': case 'orderedList':
          (n.content || []).forEach((li, i) => {
            const [first, ...rest] = li.content || [];
            const marker = n.type === 'orderedList' ? `${(n.attrs && n.attrs.start || 1) + i}. ` : '• ';
            out.push(pad + marker + (first ? notesInlineText(first) : ''));
            walk(rest, depth + 1, quote);
          });
          break;
        case 'blockquote': walk(n.content, depth, true); break;
        case 'horizontalRule': out.push('', '─'.repeat(40), ''); break;
        case 'scripture': {
          const a = n.attrs || {};
          out.push('', `[ ${a.ref}${a.tr ? '  ·  ' + a.tr : ''} ]`);
          (a.verses || []).forEach(v => out.push(`  ${v.n}  "${v.t}"`));
          out.push('');
          break;
        }
        default: walk(n.content, depth, quote);
      }
    });
    walk(doc.content, 0, false);
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function notesExportTxt() {
    const doc = notesExportDoc();
    const title = notesSession.title || 'Sermon Notes';
    const trans = TRANSLATIONS[notesSession.translation] || notesSession.translation;
    const text = [title.toUpperCase(), `${notesSession.date}  ·  ${trans}`, '═'.repeat(50), '', notesDocToText(doc)].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    a.download = (notesSession.title || 'sermon-notes').replace(/\s+/g,'-') + '.txt';
    a.click();
  }

  function notesExportPdf() {
    notesExportDoc();
    if (!notesEditor) { showToast('Open Notes to export'); return; }
    const title = notesSession.title || 'Sermon Notes';
    const trans = TRANSLATIONS[notesSession.translation] || notesSession.translation;
    const body = notesEditor.getHTML(); // serialised by the editor: text is escaped
    const w = window.open('', '_blank');
    if (!w) { showToast('Allow pop-ups to export a PDF'); return; }
    w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8">
      <title>${notesEsc(title)}</title>
      <style>
        body{font-family:Georgia,serif;max-width:660px;margin:40px auto;color:#222;font-size:14px;line-height:1.7}
        h1{font-size:22px;margin-bottom:4px}
        h2{font-size:17px;margin:22px 0 6px} h3{font-size:15px;color:#5f9a2e;margin:18px 0 4px}
        .meta{color:#666;font-size:12px;border-bottom:2px solid #7DC243;padding-bottom:10px;margin-bottom:20px}
        p{margin:6px 0}
        ul{list-style-type:disc;padding-left:1.4em;margin:4px 0} ul ul{list-style-type:circle} ul ul ul{list-style-type:square}
        ol{list-style-type:decimal;padding-left:1.6em;margin:4px 0} ol ol{list-style-type:lower-alpha} ol ol ol{list-style-type:lower-roman}
        li p{margin:2px 0}
        blockquote{margin:8px 0;padding:2px 14px;border-left:3px solid #ccc;color:#444}
        mark{background:#fff3a3}
        hr{border:none;border-top:1px solid #ddd;margin:18px 0}
        .notes-scripture{margin:12px 0;padding:10px 16px;background:#f8f7f2;border-left:3px solid #7DC243;page-break-inside:avoid}
        .notes-scripture-ref{font-family:Arial,sans-serif;font-weight:bold;font-size:12px;letter-spacing:.04em;color:#5f9a2e;margin-bottom:4px}
        .notes-scripture-text{font-style:italic;color:#444}
        @media print{body{margin:20px}}
      </style></head><body>
      <h1>${notesEsc(title)}</h1>
      <div class="meta">${notesEsc(notesSession.date)} &nbsp;·&nbsp; ${notesEsc(trans)}</div>
      ${body}</body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 400);
  }

  async function notesExportDocx() {
    const btn = document.getElementById('notes-btn-docx');
    btn.textContent = 'Loading…'; btn.disabled = true;
    try {
      const doc = notesExportDoc();
      if (!window.docx) await new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.min.js';
        s.onload = res; s.onerror = rej;
        document.head.appendChild(s);
      });
      const { Document, Paragraph, TextRun, HeadingLevel, BorderStyle, Packer, LevelFormat, AlignmentType } = window.docx;
      const title = notesSession.title || 'Sermon Notes';
      const trans = TRANSLATIONS[notesSession.translation] || notesSession.translation;
      const runs = (n, extra) => {
        const out = [];
        (n.content || []).forEach(c => {
          if (c.type === 'hardBreak') { out.push(new TextRun({ text: '', break: 1 })); return; }
          if (c.type !== 'text') return;
          const marks = (c.marks || []).map(m => m.type);
          out.push(new TextRun(Object.assign({ text: c.text, bold: marks.includes('bold'), italics: marks.includes('italic'),
            underline: marks.includes('underline') ? {} : undefined, strike: marks.includes('strike'),
            highlight: marks.includes('highlight') ? 'yellow' : undefined }, extra || {})));
        });
        return out;
      };
      let listInstance = 0;
      const children = [
        new Paragraph({ text: title, heading: HeadingLevel.HEADING_1 }),
        new Paragraph({ children: [new TextRun({ text: `${notesSession.date}  ·  ${trans}`, color: '888888', size: 22 })] }),
        new Paragraph({ text: '' }),
      ];
      const walk = (nodes, depth, quote) => (nodes || []).forEach(n => {
        const indent = quote ? { left: 720 } : undefined;
        switch (n.type) {
          case 'paragraph':
            children.push(new Paragraph({ children: runs(n, quote ? { italics: true, color: '555555' } : null), indent })); break;
          case 'heading':
            children.push(new Paragraph({ children: runs(n), heading: n.attrs && n.attrs.level === 3 ? HeadingLevel.HEADING_3 : HeadingLevel.HEADING_2 })); break;
          case 'bulletList': case 'orderedList': {
            const instance = ++listInstance;
            (n.content || []).forEach(li => (li.content || []).forEach((part, j) => {
              if (part.type === 'paragraph') {
                const p = { children: runs(part) };
                if (j === 0) p[n.type === 'orderedList' ? 'numbering' : 'bullet'] = n.type === 'orderedList'
                  ? { reference: 'notes-numbers', level: Math.min(depth, 3), instance } : { level: Math.min(depth, 3) };
                else p.indent = { left: 720 * (depth + 1) };
                children.push(new Paragraph(p));
              } else walk([part], depth + 1, quote);
            }));
            break;
          }
          case 'blockquote': walk(n.content, depth, true); break;
          case 'horizontalRule':
            children.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 1, color: 'cccccc' } }, text: '' })); break;
          case 'scripture': {
            const a = n.attrs || {};
            children.push(new Paragraph({ spacing: { before: 160 }, children: [new TextRun({ text: a.ref + (a.tr ? '  ·  ' + a.tr : ''), bold: true, color: '5f9a2e', size: 22 })] }));
            (a.verses || []).forEach(v => children.push(new Paragraph({ indent: { left: 720 }, children: [
              new TextRun({ text: `${v.n}  `, color: '5f9a2e', size: 18 }), new TextRun({ text: v.t, italics: true, color: '555555' })] })));
            children.push(new Paragraph({ text: '' }));
            break;
          }
          default: walk(n.content, depth, quote);
        }
      });
      walk(doc.content, 0, false);
      const numbering = { config: [{ reference: 'notes-numbers', levels: [0, 1, 2, 3].map(l => ({
        level: l, format: [LevelFormat.DECIMAL, LevelFormat.LOWER_LETTER, LevelFormat.LOWER_ROMAN, LevelFormat.DECIMAL][l],
        text: `%${l + 1}.`, alignment: AlignmentType.START,
        style: { paragraph: { indent: { left: 720 * (l + 1), hanging: 360 } } } })) }] };
      const blob = await Packer.toBlob(new Document({ numbering, sections: [{ children }] }));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (title.replace(/\s+/g,'-') || 'sermon-notes') + '.docx';
      a.click();
    } catch(err) {
      console.error('[notes] DOCX export failed', err);
      showToast('DOCX failed — try PDF instead.');
    } finally {
      btn.textContent = 'DOCX'; btn.disabled = false;
    }
  }

  // ── TOAST & HELPERS ──────────────────────────────────────────────────────

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('notes-toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function notesEsc(s) {
    return String(s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  }

  function todayDate() {
    return new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  }

  // ── Reading font ──
  const FONT_MAP = {
    cormorant:    "'Cormorant Garamond', Georgia, serif",
    bookerly:     "'Lora', Georgia, serif",
    literata:     "'Literata', Georgia, serif",
    merriweather: "'Merriweather', Georgia, serif",
    noto:         "'Noto Serif', Georgia, serif",
    georgia:      "Georgia, serif",
    inter:        "'Inter', sans-serif",
    atkinson:     "'Atkinson Hyperlegible', sans-serif",
    opendyslexic: "'OpenDyslexic', Arial, sans-serif"
  };
  function applyReadingFont(key) {
    const family = FONT_MAP[key] || FONT_MAP.cormorant;
    document.documentElement.style.setProperty('--reading-font', family);
    const sel = document.getElementById('sel-reading-font');
    if (sel) sel.value = key;
    try { lsSet('bibleFont', key); } catch(e) {}
  }
  (function() {
    try {
      const saved = lsGet('bibleFont');
      if (saved && FONT_MAP[saved]) applyReadingFont(saved);
    } catch(e) {}
  })();

  function historyBack() {
    if (historyIndex <= 0) return;
    _histNavActive = true;
    historyIndex--;
    const entry = readingHistory[historyIndex];
    currentBook = BOOKS.find(b => b.name === entry.bookName);
    currentChapter = entry.chapter;
    if (currentBook.testament !== currentTestament) setTestamentSilent(currentBook.testament);
    highlightVerse = null;
    syncDropdowns();
    renderPassage();
    _histNavActive = false;
    syncHistoryBtns();
  }

  function historyForward() {
    if (historyIndex >= readingHistory.length - 1) return;
    _histNavActive = true;
    historyIndex++;
    const entry = readingHistory[historyIndex];
    currentBook = BOOKS.find(b => b.name === entry.bookName);
    currentChapter = entry.chapter;
    if (currentBook.testament !== currentTestament) setTestamentSilent(currentBook.testament);
    highlightVerse = null;
    syncDropdowns();
    renderPassage();
    _histNavActive = false;
    syncHistoryBtns();
  }

  // ── Theme (dark / sepia) ──
  function toggleDarkMode() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
    try { lsSet('bibleTheme', document.documentElement.getAttribute('data-theme')); } catch(e) {}
    syncThemeBtns();
  }
  function toggleSepiaMode() {
    const isSepia = document.documentElement.getAttribute('data-theme') === 'sepia';
    document.documentElement.setAttribute('data-theme', isSepia ? 'light' : 'sepia');
    try { lsSet('bibleTheme', document.documentElement.getAttribute('data-theme')); } catch(e) {}
    syncThemeBtns();
  }
  function syncThemeBtns() {
    const theme = document.documentElement.getAttribute('data-theme') || 'light';
    const darkBtn  = document.getElementById('btn-dark');
    const sepiaBtn = document.getElementById('btn-sepia');
    if (darkBtn)  darkBtn.textContent = theme === 'dark' ? '☀ Light' : '🌙 Dark';
    if (sepiaBtn) sepiaBtn.classList.toggle('active', theme === 'sepia');
  }


  // Initialise on load
  notesInit();
  // Sign-in may have finished before this script ran (see initAuth): catch up
  if (currentAuthUser && !isAnonUser(currentAuthUser)) notesOnSignedIn(currentAuthUser);
  syncThemeBtns();
  syncHistoryBtns();

  // ── My Highlights Panel ──────────────────────────────────────────────────

  const HL_COLOR_HEX = { yellow:'#f5e642', green:'#6ed67e', blue:'#7ab8f5', pink:'#f5a0c0', orange:'#f5a942' };

  let hlPanelFilterBook  = '';
  let hlPanelFilterColor = '';
  let hlPanelFilterTag   = '';

  function openHighlightsPanel(opts) {
    const dd = document.getElementById('study-dropdown-menu');
    if (dd) dd.classList.remove('open');
    if (!document.body.classList.contains('notes-split')) closeAtlasPanel();
    if (opts && typeof opts.tag === 'string') {
      // Opened from a tag chip: show every verse with that tag, whatever the other filters were
      hlPanelFilterTag  = opts.tag;
      hlPanelFilterBook = '';
      const bookSel = document.getElementById('hl-filter-book');
      if (bookSel) bookSel.value = '';
      hlPanelFilterColor = '';
      document.getElementById('hl-cf-all').classList.add('active');
      document.querySelectorAll('#hl-color-filters .hl-cf-btn').forEach(b => b.classList.remove('active'));
      const body = document.getElementById('hl-panel-body');
      if (body) body.scrollTop = 0;
    }
    document.getElementById('hl-panel').classList.add('visible');
    document.body.classList.add('hl-panel-open');
    renderHighlightsPanel();
    initHlPanelDrag();
    const u = currentAuthUser;
    const isAnon = !u || (u.is_anonymous === true && !u.email && !(u.identities?.length));
    document.getElementById('hl-anon-nudge').style.display = isAnon ? 'block' : 'none';
  }

  function closeHighlightsPanel() {
    document.getElementById('hl-panel').classList.remove('visible');
    document.body.classList.remove('hl-panel-open');
  }

  // ── Atlas Panel ──────────────────────────────────────────────────────────
  // atlas.js and its data (basemap + relief, ~0.7 MB) load on first open and are cached by the
  // service worker, so the map works offline after one visit.

  let atlasInst = null;
  let atlasScriptPromise = null;

  function loadAtlasScript() {
    if (window.Atlas) return Promise.resolve();
    if (!atlasScriptPromise) {
      // Revalidate on every open: the host sends max-age of about 15 days, so a plain <script src>
      // would keep serving the previous atlas.js from the HTTP cache after a deploy.
      atlasScriptPromise = fetch('/atlas.js', { cache: 'no-cache' })
        .then(r => { if (!r.ok) throw new Error('atlas.js ' + r.status); return r.text(); })
        .then(code => { const s = document.createElement('script'); s.textContent = code; document.head.appendChild(s); s.remove(); })
        .catch(e => { atlasScriptPromise = null; throw e; });
    }
    return atlasScriptPromise;
  }

  function atlasThemeName() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  async function openAtlasPanel() {
    const dd = document.getElementById('study-dropdown-menu');
    if (dd) dd.classList.remove('open');
    if (!document.body.classList.contains('notes-split')) closeHighlightsPanel();
    if (!atlasWidePrefApplied) { atlasWidePrefApplied = true; if (lsGet('coc-atlas-wide') === '1') setAtlasWide(true); }
    document.getElementById('atlas-panel').classList.add('visible');
    document.body.classList.add('atlas-open');
    const host = document.getElementById('atlas-map');
    if (atlasInst) { atlasInst._resize(); if (atlasDirty) atlasSync(); return; }
    host.innerHTML = '<div class="atlas-msg" id="atlas-msg">Loading map…</div>';
    try {
      await loadAtlasScript();
      host.innerHTML = '';
      atlasInst = new Atlas(host, { base: '/' });
      atlasInst.theme(atlasThemeName());
      new MutationObserver(() => atlasInst && atlasInst.theme(atlasThemeName()))
        .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      atlasPlaces = new Atlas.PlacesLayer('places', { src: 'atlas-places.json' });
      await atlasInst.addLayer(atlasPlaces);
      atlasSync();
    } catch (e) {
      host.innerHTML = '<div class="atlas-msg">The map could not be loaded. Check your connection and try again.</div>';
    }
  }

  function closeAtlasPanel() {
    document.getElementById('atlas-panel').classList.remove('visible');
    document.body.classList.remove('atlas-open');
  }

  // Enlarge: a bigger map fits places that are far apart (Esther 1 spans Ethiopia to India)
  // The choice is remembered (localStorage) so the panel opens the same size next time.
  let atlasWidePrefApplied = false;
  function setAtlasWide(on) {
    document.getElementById('atlas-panel').classList.toggle('atlas-wide', on);
    document.body.classList.toggle('atlas-wide', on);
    const b = document.getElementById('atlas-wide-btn');
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Make atlas narrower' : 'Make atlas wider');
    b.title = on ? 'Make the atlas narrower' : 'Make the atlas wider';
    b.querySelector('.atlas-wide-label').textContent = on ? 'Narrower' : 'Wider';
    if (atlasInst) { atlasInst._resize(); atlasDirty = true; atlasSync(); }
  }
  function toggleAtlasWide() {
    const on = !document.getElementById('atlas-panel').classList.contains('atlas-wide');
    setAtlasWide(on);
    lsSet('coc-atlas-wide', on ? '1' : '0');
  }

  // The atlas shows the places named in the chapter being read. renderPassage() calls atlasSync()
  // on every navigation; while the panel is closed the change is remembered (atlasDirty) and applied
  // when it opens. OSIS codes match atlas-places.json and follow the canonical order of BOOKS.
  const OSIS_BOOKS = ['Gen','Exod','Lev','Num','Deut','Josh','Judg','Ruth','1Sam','2Sam','1Kgs','2Kgs','1Chr','2Chr','Ezra','Neh','Esth','Job','Ps','Prov','Eccl','Song','Isa','Jer','Lam','Ezek','Dan','Hos','Joel','Amos','Obad','Jonah','Mic','Nah','Hab','Zeph','Hag','Zech','Mal','Matt','Mark','Luke','John','Acts','Rom','1Cor','2Cor','Gal','Eph','Phil','Col','1Thess','2Thess','1Tim','2Tim','Titus','Phlm','Heb','Jas','1Pet','2Pet','1John','2John','3John','Jude','Rev'];
  let atlasPlaces = null;
  let atlasDirty = true;

  function atlasSync() {
    const panel = document.getElementById('atlas-panel');
    if (!atlasInst || !atlasPlaces || !panel || !panel.classList.contains('visible')) { atlasDirty = true; return; }
    atlasDirty = false;
    const i = BOOKS.indexOf(currentBook);
    if (i < 0) return;
    const ref = currentBook.name + ' ' + currentChapter;
    const title = panel.querySelector('.hl-panel-title');
    if (title) title.textContent = 'Atlas · ' + ref;
    atlasPlaces.showChapter(OSIS_BOOKS[i] + '.' + currentChapter, { ref });
  }

  function hlFilterChanged() {
    hlPanelFilterBook = document.getElementById('hl-filter-book').value;
    renderHighlightsPanel();
  }

  function hlSetColorFilter(color) {
    hlPanelFilterColor = color;
    document.getElementById('hl-cf-all').classList.toggle('active', !color);
    document.querySelectorAll('#hl-color-filters .hl-cf-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.color === color);
    });
    renderHighlightsPanel();
  }

  function hlSetTagFilter(tag) {
    hlPanelFilterTag = tag;
    renderHighlightsPanel();
  }

  function renderHighlightsPanel() {
    const body    = document.getElementById('hl-panel-body');
    const bookSel = document.getElementById('hl-filter-book');

    // Count every tag across all highlights (for the tag chip bar)
    const tagCounts = {};
    Object.values(HIGHLIGHT_CACHE).forEach(e => (e.tags || []).forEach(t => { tagCounts[t] = (tagCounts[t] || 0) + 1; }));
    const allTags = Object.keys(tagCounts).sort();
    if (hlPanelFilterTag && !tagCounts[hlPanelFilterTag]) hlPanelFilterTag = ''; // tag no longer exists

    // Rebuild tag filter row
    const tagRow = document.getElementById('hl-tag-filter-row');
    if (tagRow) {
      if (allTags.length === 0) {
        tagRow.style.display = 'none';
      } else {
        tagRow.style.display = '';
        const allChip = `<button class="hl-tag-filter-chip${hlPanelFilterTag === '' ? ' active' : ''}" onclick="hlSetTagFilter('')">All tags</button>`;
        const chips = allTags.map(t => {
          const safe = hlEsc(t);
          return `<button class="hl-tag-filter-chip${hlPanelFilterTag === t ? ' active' : ''}" data-tag="${safe}" onclick="hlSetTagFilter(this.dataset.tag)">${safe} <span class="hl-tag-count">${tagCounts[t]}</span></button>`;
        }).join('');
        tagRow.innerHTML = allChip + chips;
      }
    }

    // Collect highlights, applying all active filters
    const byBook = {};
    Object.entries(HIGHLIGHT_CACHE).forEach(([key, entry]) => {
      const [book, chStr, verseStr] = key.split(':');
      if (!book) return;
      if (hlPanelFilterBook  && book !== hlPanelFilterBook) return;
      if (hlPanelFilterColor && entry.color !== hlPanelFilterColor) return;
      if (hlPanelFilterTag   && !(entry.tags || []).includes(hlPanelFilterTag)) return;
      if (!byBook[book]) byBook[book] = [];
      byBook[book].push({ book, chapter: parseInt(chStr), verse: parseInt(verseStr), entry });
    });

    const orderedBooks = BOOKS.map(b => b.name).filter(n => byBook[n]);

    // Rebuild book filter options
    const prevBook = bookSel.value;
    const booksWithHighlights = BOOKS.map(b => b.name).filter(n =>
      Object.keys(HIGHLIGHT_CACHE).some(k => k.startsWith(n + ':'))
    );
    bookSel.innerHTML = '<option value="">All books</option>';
    booksWithHighlights.forEach(n => {
      const opt = document.createElement('option');
      opt.value = n; opt.textContent = n;
      if (n === prevBook) opt.selected = true;
      bookSel.appendChild(opt);
    });

    if (orderedBooks.length === 0) {
      body.innerHTML = `<div class="hl-empty">No highlights match these filters.</div>`;
      return;
    }

    let html = '';
    orderedBooks.forEach(bookName => {
      const verses = byBook[bookName].sort((a, b) => a.chapter - b.chapter || a.verse - b.verse);
      html += `<div class="hl-book-group"><div class="hl-book-head">${bookName}</div>`;
      verses.forEach(({ book, chapter, verse, entry }) => {
        const bookObj = BOOKS.find(b => b.name === book);
        const bookNum = getBollsBookNum(bookObj);
        let rawVal = BIBLE_CACHE[currentTranslation]?.[bookNum]?.[chapter]?.[verse];
        let text = '';
        if (rawVal && typeof rawVal === 'object' && rawVal.t != null) text = rawVal.t;
        else if (typeof rawVal === 'string') text = rawVal;

        const dotStyle = entry.style === 'underline'
          ? `hl-verse-dot ul-dot" style="border-color:${HL_COLOR_HEX[entry.color] || '#ccc'}`
          : `hl-verse-dot" style="background:${HL_COLOR_HEX[entry.color] || '#ccc'}`;

        const tags = entry.tags || [];
        const tagsHtml = tags.length
          ? `<div class="hl-verse-tags">${tags.map(t => `<button type="button" class="hl-verse-tag${hlPanelFilterTag === t ? ' active' : ''}" data-tag="${hlEsc(t)}" onclick="event.stopPropagation();hlSetTagFilter(this.dataset.tag)" title="Show all verses tagged ${hlEsc(t)}">${hlEsc(t)}</button>`).join('')}</div>`
          : '';

        const bookEsc = book.replace(/'/g, "\\'");
        html += `<div class="hl-verse-row" onclick="hlPanelNavigate('${bookEsc}',${chapter},${verse})">
          <span class="${dotStyle}"></span>
          <span class="hl-verse-ref">${chapter}:${verse}</span>
          <div class="hl-verse-row-inner">
            <span class="hl-verse-text${text ? '' : ' no-text'}">${text ? hlEsc(text) : 'Tap to read'}</span>
            ${tagsHtml}
          </div>
        </div>`;
      });
      html += '</div>';
    });
    body.innerHTML = html;
  }

  function hlPanelNavigate(bookName, chapter, verse) {
    const book = BOOKS.find(b => b.name === bookName);
    if (!book) return;
    currentBook = book;
    currentChapter = chapter;
    if (book.testament !== currentTestament) setTestamentSilent(book.testament);
    highlightVerse = verse;
    syncDropdowns();
    renderPassage().then(() => renderHighlightsPanel());
  }

  function hlEsc(s) {
    return String(s).replace(/[&<>"']/g,
      c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  function initHlPanelDrag() {
    const handle = document.getElementById('hl-drag-handle');
    const panel  = document.getElementById('hl-panel');
    if (!handle || !panel || handle._hlDragInit) return;
    handle._hlDragInit = true;

    const SNAP_COMPACT = 180;
    const snapMid  = () => Math.round(window.innerHeight * 0.55);
    const snapFull = () => Math.round(window.innerHeight * 0.85);
    let startY = 0, startH = 0, dragging = false;

    handle.addEventListener('pointerdown', e => {
      if (window.innerWidth > 860) return;
      dragging = true;
      startY = e.clientY;
      startH = panel.getBoundingClientRect().height;
      panel.style.transition = 'none';
      handle.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    handle.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dy = startY - e.clientY;
      panel.style.height = Math.max(SNAP_COMPACT, Math.min(snapFull() + 20, startH + dy)) + 'px';
    });
    const snapTo = () => {
      if (!dragging) return;
      dragging = false;
      const cur = panel.getBoundingClientRect().height;
      const snaps = [SNAP_COMPACT, snapMid(), snapFull()];
      const target = snaps.reduce((a, b) => Math.abs(b - cur) < Math.abs(a - cur) ? b : a);
      panel.style.transition = 'height 0.3s cubic-bezier(0.34,1.56,0.64,1)';
      panel.style.height = target + 'px';
    };
    handle.addEventListener('pointerup', snapTo);
    handle.addEventListener('pointercancel', snapTo);
  }
