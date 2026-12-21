// COC Bible Reader — main script: books and reading, translations, highlights, sign-in, search,
// commentary, dictionary, Strong's, cross-references. Loaded as a classic script (shared globals)
// by bible-reader.html; moved out of the page unchanged in session 37 (next: split into modules).

// ── Book Data ──
const OT = [
  ["Genesis",50],["Exodus",40],["Leviticus",27],["Numbers",36],["Deuteronomy",34],
  ["Joshua",24],["Judges",21],["Ruth",4],["1 Samuel",31],["2 Samuel",24],
  ["1 Kings",22],["2 Kings",25],["1 Chronicles",29],["2 Chronicles",36],
  ["Ezra",10],["Nehemiah",13],["Esther",10],["Job",42],["Psalms",150],
  ["Proverbs",31],["Ecclesiastes",12],["Song of Solomon",8],["Isaiah",66],
  ["Jeremiah",52],["Lamentations",5],["Ezekiel",48],["Daniel",12],["Hosea",14],
  ["Joel",3],["Amos",9],["Obadiah",1],["Jonah",4],["Micah",7],["Nahum",3],
  ["Habakkuk",3],["Zephaniah",3],["Haggai",2],["Zechariah",14],["Malachi",4]
];
const NT = [
  ["Matthew",28],["Mark",16],["Luke",24],["John",21],["Acts",28],
  ["Romans",16],["1 Corinthians",16],["2 Corinthians",13],["Galatians",6],
  ["Ephesians",6],["Philippians",4],["Colossians",4],["1 Thessalonians",5],
  ["2 Thessalonians",3],["1 Timothy",6],["2 Timothy",4],["Titus",3],
  ["Philemon",1],["Hebrews",13],["James",5],["1 Peter",5],["2 Peter",3],
  ["1 John",5],["2 John",1],["3 John",1],["Jude",1],["Revelation",22]
];
const BOOKS = [
  ...OT.map(b => ({ name: b[0], chapters: b[1], testament: 'ot' })),
  ...NT.map(b => ({ name: b[0], chapters: b[1], testament: 'nt' }))
];

const TRANSLATIONS = {
  web:   'World English Bible',
  webplus: 'World English Bible +',
  kjv:   'King James Version',
  asv:   'American Standard Version',
  ylt:   "Young's Literal Translation",
  rvr09: 'Reina-Valera 1909',
  nkjv:  'New King James Version',
  lsv:   'Literal Standard Version',
  lxxe:  'English Septuagint (1851)',
  darby: 'Darby Bible (1890)',
  kjvs:  "King James Version + Strong's",
  asvs:  "American Standard Version + Strong's",
  bsb:   "Berean Standard Bible + Strong's"
};

const BOOK_ABBR = {
  Genesis:'Gen', Exodus:'Exo', Leviticus:'Lev', Numbers:'Num', Deuteronomy:'Deut',
  Joshua:'Josh', Judges:'Judg', Ruth:'Ruth', '1 Samuel':'1Sam', '2 Samuel':'2Sam',
  '1 Kings':'1Kgs', '2 Kings':'2Kgs', '1 Chronicles':'1Chr', '2 Chronicles':'2Chr',
  Ezra:'Ezra', Nehemiah:'Neh', Esther:'Est', Job:'Job', Psalms:'Ps', Proverbs:'Prov',
  Ecclesiastes:'Eccl', 'Song of Solomon':'SoS', Isaiah:'Isa', Jeremiah:'Jer',
  Lamentations:'Lam', Ezekiel:'Ezek', Daniel:'Dan', Hosea:'Hos', Joel:'Joel',
  Amos:'Amos', Obadiah:'Obad', Jonah:'Jon', Micah:'Mic', Nahum:'Nah', Habakkuk:'Hab',
  Zephaniah:'Zeph', Haggai:'Hag', Zechariah:'Zech', Malachi:'Mal',
  Matthew:'Matt', Mark:'Mark', Luke:'Luke', John:'John', Acts:'Acts',
  Romans:'Rom', '1 Corinthians':'1Cor', '2 Corinthians':'2Cor', Galatians:'Gal',
  Ephesians:'Eph', Philippians:'Phil', Colossians:'Col',
  '1 Thessalonians':'1Thes', '2 Thessalonians':'2Thes', '1 Timothy':'1Tim',
  '2 Timothy':'2Tim', Titus:'Titus', Philemon:'Phlm', Hebrews:'Heb', James:'Jas',
  '1 Peter':'1Pet', '2 Peter':'2Pet', '1 John':'1Jn', '2 John':'2Jn',
  '3 John':'3Jn', Jude:'Jude', Revelation:'Rev'
};
const TRANSLATION_ABBR = {
  web:   'WEB',
  webplus: 'WEB+',
  kjv:   'KJV',
  asv:   'ASV',
  ylt:   'YLT',
  rvr09: 'RVR09',
  nkjv:  'NKJV',
  lsv:   'LSV',
  lxxe:  'LXXE',
  darby: 'DARBY',
  kjvs:  'KJV+S',
  asvs:  'ASV+S',
  bsb:   'BSB+S'
};

// NKJV is the only translation still served via bolls.life API (copyright)
const BOLLS_CODE = {
  nkjv: 'NKJV'
};

// Translations with Strong's numbers
const STRONGS_TRANSLATIONS = new Set(['kjvs', 'asvs', 'bsb']);

const TRANSLATION_INFO = {
  nkjv: {
    full: 'New King James Version',
    year: 1982,
    body: `The New King James Version was commissioned in 1975 and completed in 1982, produced by 130 scholars with a mandate to preserve the literary and devotional character of the KJV while rendering it in the cadences of contemporary English. It retains the Masoretic Text for the Old Testament and the Textus Receptus for the New — the Byzantine manuscript tradition — standing in deliberate continuity with the received text tradition of the Reformation church. Where the critical text tradition diverges, variant readings are noted in the margin rather than incorporated into the body. The result is a translation that honours the theological and ecclesiastical heritage of the KJV without the barrier of archaic language.`
  },
  kjvs: {
    full: "King James Version + Strong's",
    year: 1611,
    body: `Few documents in the English-speaking world have shaped the interior life of a civilisation as profoundly as the King James Bible. Produced between 1604 and 1611 by six companies of scholars drawn from the finest biblical minds in England, it was built upon the Masoretic Text for the Old Testament and the Textus Receptus for the New — the received Greek text standing in the Byzantine manuscript tradition — while drawing on the work of Tyndale, Coverdale, and the Bishops' Bible before it. Its formal equivalence prose became the literary and spiritual standard of the English tongue for four centuries. Augmented here with James Strong's exhaustive numerical concordance (1890): every word is tagged to its corresponding Hebrew, Aramaic, or Greek lexicon entry, enabling word-by-word study of the original languages without prior knowledge of them.`
  },
  asvs: {
    full: "American Standard Version + Strong's",
    year: 1901,
    body: `The ASV emerged from a transatlantic collaboration of scholars who believed the KJV stood in need of revision in light of advances in textual criticism. For the New Testament it broke decisively with the Textus Receptus, adopting the Westcott-Hort critical text — grounded in the Alexandrian manuscripts, preeminently Codex Sinaiticus and Codex Vaticanus — representing what its compilers judged to be a purer and more ancient witness to the original text. The result is a translation of rigorous formal equivalence, particularly notable for its consistent rendering of the divine name. Augmented with Strong's numerical tagging: where the ASV's more exacting translation departs from the KJV, the tagging allows the reader to trace those choices back to the Greek or Hebrew with full lexical context.`
  },
  webplus: {
    full: 'World English Bible +',
    year: 2000,
    body: `WEB+ is the World English Bible text — a public-domain revision of the American Standard Version resting on the Biblia Hebraica Stuttgartensia and the Byzantine Majority Text — set alongside classic Bible engravings: the plates of Gustave Doré (1866), with woodcuts by Julius Schnorr von Carolsfeld (1860) filling the passages Doré did not illustrate. Each plate sits directly after the verses it illustrates; tap a plate to enlarge it, or enter Presentation Mode to see each one as a full-screen slide. The plates are public domain, drawn from Wikimedia Commons; plates for the Apocrypha are left out. Where Doré already has a plate for a passage Schnorr's is left out; some New Testament plates of Doré's come from later printings of his work. Each plate is captioned with its artist. WEB+ is the home for features that go beyond the plain text; it is not offered in Parallel view or Search because its words are identical to the World English Bible.`
  },
  web: {
    full: 'World English Bible',
    year: 2000,
    body: `The World English Bible stands in the lineage of the great Protestant translation tradition, being a thoroughgoing revision of the American Standard Version undertaken by Rainbow Missions Inc. and completed in 2000. Its textual foundation is the Biblia Hebraica Stuttgartensia for the Old Testament and the Byzantine Majority Text for the New — a deliberate confessional choice, favouring the manuscript tradition preserved through the Eastern church over the Alexandrian critical text preferred by most modern versions. Its translational philosophy balances fidelity to the source with idiomatic contemporary English, and it stands apart from virtually every other modern translation in carrying no copyright restrictions whatsoever, existing entirely in the public domain for the free use of the church universal.`
  },
  lsv: {
    full: 'Literal Standard Version',
    year: 2020,
    body: `The Literal Standard Version is the most recent and most rigorous entry in the formal equivalence tradition, produced by Covenant Press as a systematic revision of Young's Literal Translation. Drawing from the Biblia Hebraica Stuttgartensia for the Old Testament and the Majority Text tradition for the New, it preserves Young's commitment to mirror-like fidelity to the original languages while correcting his more impenetrable renderings. It makes no concession to readability where readability would require interpretive licence. For the student who wishes to work as close to the Hebrew and Greek as the English language permits, it is without peer among public domain translations.`
  },
  ylt: {
    full: "Young's Literal Translation",
    year: 1862,
    body: `Robert Young — lexicographer, orientalist, and compiler of the celebrated Young's Analytical Concordance — produced this translation as a scholarly instrument rather than a reading Bible, and it should be approached as such. Working from the Masoretic Text and the Textus Receptus, he pursued a degree of formal equivalence so exacting that it bordered on the radical: verb tenses are rendered with a literalism that most translators would consider unidiomatic, divine names are transliterated rather than rendered, and nothing is smoothed for the convenience of the reader. What emerges is a translation that forces the serious student to confront the strangeness and precision of the original text rather than a domesticated English approximation of it.`
  },
  lxxe: {
    full: 'English Septuagint (Brenton)',
    year: 1851,
    body: `The Septuagint is the ancient Greek translation of the Hebrew scriptures, produced in Alexandria between the 3rd and 1st centuries BC, and it is the Bible of the New Testament. When the apostles quote the Old Testament — as they do on nearly every page — they quote overwhelmingly from the Septuagint rather than the Hebrew Masoretic Text. To read the New Testament without access to it is to read without the lens through which its authors saw scripture. Sir Lancelot Brenton's 1851 English rendering, based chiefly on the Codex Vaticanus with reference to the Codex Alexandrinus, remains the standard English translation of this foundational text. Old Testament only.`
  },
  rvr09: {
    full: 'Reina-Valera 1909',
    year: 1909,
    body: `The Reina-Valera is the King James Bible of the Spanish-speaking world — not merely in stature but in spiritual lineage. Its origins lie in the courageous work of Casiodoro de Reina, a former Hieronymite monk who, at great personal peril, produced the first complete Spanish Bible in 1569 while living in exile from the Inquisition. Drawing from the Hebrew Masoretic Text, the Textus Receptus, and the labours of earlier Reformation translators, it was a confessional act as much as a scholarly one. Cipriano de Valera revised it in 1602, and the 1909 edition modernised its language while preserving the formal equivalence character and ecclesiastical gravity of the original. For four centuries it has been the Bible in which the Spanish-speaking church has heard the voice of God.`
  },
  bsb: {
    full: "Berean Standard Bible + Strong's",
    year: 2016,
    body: `The Berean Standard Bible is a modern English translation produced by the Berean Bible Translation Committee under Dr. Gary Hill, first released in 2008 as the Berean Study Bible and renamed in 2020. It aims to be literal yet readable, keeping close to the structure of the original while writing natural English. The Old Testament follows the Masoretic Text (Biblia Hebraica Stuttgartensia and the Leningrad Codex), with the Dead Sea Scrolls, Septuagint and Vulgate consulted where the Hebrew is difficult. The New Testament follows the Nestle-Aland and UBS critical Greek texts, with the Majority Text consulted and variants noted. Inclusive language is used where the context points to a mixed group, such as brothers and sisters; masculine terms for God are kept. It was dedicated to the public domain on 30 April 2023. Every translated word is aligned to its Hebrew or Greek source, so each is tagged here with its Strong's number: tap a word to study the original.`
  },
  darby: {
    full: 'Darby Bible (1890)',
    year: 1890,
    body: `John Nelson Darby was among the most formidable biblical scholars of the nineteenth century — a trained lawyer turned theologian who mastered Hebrew, Greek, Latin, French, and German in order to work directly from the source texts without mediation. His translation, revised through multiple editions and finalised in 1890, was produced not for ecclesiastical use but as a precision instrument for serious study: a formal equivalence rendering that attempts to track the grammar and idiom of the underlying texts as closely as the English language will permit. The New Testament in particular is regarded by scholars as one of the most rigorous English renderings of the Greek, preserving distinctions in tense and voice that most translations smooth over for readability. Darby translated from the Hebrew Masoretic Text for the Old Testament and from the critical Greek text for the New, which in places produces significant divergence from the Textus Receptus tradition of the KJV. His translation is the natural companion to detailed word study and to any reader who wants to sit as close as possible to the original text without reading the biblical languages directly.`
  }
};

const BOOK_INFO = {
  // ── Old Testament ──
  'Genesis':         { dated: 'c. 1400 BC',       author: 'Moses',                          audience: 'Israel' },
  'Exodus':          { dated: 'c. 1400 BC',        author: 'Moses',                          audience: 'Israel' },
  'Leviticus':       { dated: 'c. 1400 BC',        author: 'Moses',                          audience: 'Israel (priests & people)' },
  'Numbers':         { dated: 'c. 1400 BC',        author: 'Moses',                          audience: 'Israel' },
  'Deuteronomy':     { dated: 'c. 1400 BC',        author: 'Moses',                          audience: 'Second-generation Israel' },
  'Joshua':          { dated: 'c. 1380 BC',        author: 'Joshua',                         audience: 'Israel' },
  'Judges':          { dated: 'c. 1050 BC',        author: 'Samuel (traditional)',            audience: 'Israel' },
  'Ruth':            { dated: 'c. 1000 BC',        author: 'Unknown',                        audience: 'Israel' },
  '1 Samuel':        { dated: 'c. 950 BC',         author: 'Samuel, Gad & Nathan',           audience: 'Israel' },
  '2 Samuel':        { dated: 'c. 950 BC',         author: 'Multiple authors',               audience: 'Israel' },
  '1 Kings':         { dated: 'c. 550 BC',         author: 'Deuteronomistic historian',      audience: 'Exilic Israel' },
  '2 Kings':         { dated: 'c. 550 BC',         author: 'Deuteronomistic historian',      audience: 'Exilic Israel' },
  '1 Chronicles':    { dated: 'c. 400 BC',         author: 'Ezra (traditional)',             audience: 'Post-exilic Israel' },
  '2 Chronicles':    { dated: 'c. 400 BC',         author: 'Ezra (traditional)',             audience: 'Post-exilic Israel' },
  'Ezra':            { dated: 'c. 400 BC',         author: 'Ezra',                           audience: 'Post-exilic community' },
  'Nehemiah':        { dated: 'c. 400 BC',         author: 'Nehemiah',                       audience: 'Post-exilic community' },
  'Esther':          { dated: 'c. 400 BC',         author: 'Unknown',                        audience: 'Jews in the Diaspora' },
  'Job':             { dated: 'c. Unknown (patriarchal era)', author: 'Unknown',              audience: 'Universal' },
  'Psalms':          { dated: 'c. 1000–400 BC',    author: 'David, Asaph, Sons of Korah & others', audience: "Israel's worship community" },
  'Proverbs':        { dated: 'c. 950–700 BC',     author: 'Solomon & others',               audience: 'Israel (youth & general)' },
  'Ecclesiastes':    { dated: 'c. 935 BC',         author: 'Qohelet (Solomon, traditional)', audience: 'Universal' },
  'Song of Solomon': { dated: 'c. 950 BC',         author: 'Solomon',                        audience: 'Israel' },
  'Isaiah':          { dated: 'c. 740–700 BC',     author: 'Isaiah',                         audience: 'Judah & the nations' },
  'Jeremiah':        { dated: 'c. 627–585 BC',     author: 'Jeremiah',                       audience: 'Judah before & during exile' },
  'Lamentations':    { dated: 'c. 586 BC',         author: 'Jeremiah (traditional)',         audience: 'Exilic Judah' },
  'Ezekiel':         { dated: 'c. 593–571 BC',     author: 'Ezekiel',                        audience: 'Jewish exiles in Babylon (modern Iraq)' },
  'Daniel':          { dated: 'c. 605–530 BC',     author: 'Daniel',                         audience: 'Jews under foreign rule in Babylon (modern Iraq)' },
  'Hosea':           { dated: 'c. 750 BC',         author: 'Hosea',                          audience: 'Northern Kingdom (Israel)' },
  'Joel':            { dated: 'c. 835 BC',         author: 'Joel',                           audience: 'Judah' },
  'Amos':            { dated: 'c. 760 BC',         author: 'Amos',                           audience: 'Northern Kingdom (Israel)' },
  'Obadiah':         { dated: 'c. 586 BC',         author: 'Obadiah',                        audience: 'Judah' },
  'Jonah':           { dated: 'c. 785 BC',         author: 'Unknown',                        audience: 'Universal' },
  'Micah':           { dated: 'c. 735–700 BC',     author: 'Micah',                          audience: 'Judah & Israel' },
  'Nahum':           { dated: 'c. 663–612 BC',     author: 'Nahum',                          audience: 'Judah' },
  'Habakkuk':        { dated: 'c. 609–605 BC',     author: 'Habakkuk',                       audience: 'Judah' },
  'Zephaniah':       { dated: 'c. 640–609 BC',     author: 'Zephaniah',                      audience: 'Judah' },
  'Haggai':          { dated: 'c. 520 BC',         author: 'Haggai',                         audience: 'Post-exilic community' },
  'Zechariah':       { dated: 'c. 520–480 BC',     author: 'Zechariah',                      audience: 'Post-exilic community' },
  'Malachi':         { dated: 'c. 430 BC',         author: 'Malachi',                        audience: 'Post-exilic community' },
  // ── New Testament ──
  'Matthew':         { dated: 'c. 80–90 AD',        author: 'Matthew (Levi)',                 audience: 'Jewish Christians' },
  'Mark':            { dated: 'c. 65–70 AD',        author: 'John Mark',                      audience: 'Roman Christians' },
  'Luke':            { dated: 'c. 80–85 AD',        author: 'Luke',                           audience: 'Theophilus / Gentile Christians' },
  'John':            { dated: 'c. 90–95 AD',        author: 'John the Apostle',               audience: 'General Christian audience' },
  'Acts':            { dated: 'c. 80–85 AD',        author: 'Luke',                           audience: 'Theophilus / Gentile Christians' },
  'Romans':          { dated: 'c. 57 AD',           author: 'Paul',                           audience: 'The church at Rome (modern Italy)' },
  '1 Corinthians':   { dated: 'c. 55 AD',           author: 'Paul',                           audience: 'The church at Corinth (modern Greece)' },
  '2 Corinthians':   { dated: 'c. 56 AD',           author: 'Paul',                           audience: 'The church at Corinth (modern Greece)' },
  'Galatians':       { dated: 'c. 49 AD',           author: 'Paul',                           audience: 'The churches of Galatia (modern central Turkey)' },
  'Ephesians':       { dated: 'c. 62 AD',           author: 'Paul',                           audience: 'The church at Ephesus (modern western Turkey)' },
  'Philippians':     { dated: 'c. 62 AD',           author: 'Paul',                           audience: 'The church at Philippi (modern northern Greece)' },
  'Colossians':      { dated: 'c. 62 AD',           author: 'Paul',                           audience: 'The church at Colossae (modern western Turkey)' },
  '1 Thessalonians': { dated: 'c. 51 AD',           author: 'Paul',                           audience: 'The church at Thessalonica (modern Thessaloniki, Greece)' },
  '2 Thessalonians': { dated: 'c. 51–52 AD',        author: 'Paul',                           audience: 'The church at Thessalonica (modern Thessaloniki, Greece)' },
  '1 Timothy':       { dated: 'c. 63 AD',           author: 'Paul',                           audience: 'Timothy, minister at Ephesus (modern western Turkey)' },
  '2 Timothy':       { dated: 'c. 67 AD',           author: 'Paul',                           audience: 'Timothy' },
  'Titus':           { dated: 'c. 63 AD',           author: 'Paul',                           audience: 'Titus, minister in Crete (modern Greece)' },
  'Philemon':        { dated: 'c. 62 AD',           author: 'Paul',                           audience: 'Philemon, a believer at Colossae (modern western Turkey)' },
  'Hebrews':         { dated: 'c. 65–70 AD',        author: 'Unknown',                        audience: 'Jewish Christians' },
  'James':           { dated: 'c. 49 AD',           author: 'James (brother of Jesus)',       audience: 'Jewish Christians scattered throughout the Diaspora' },
  '1 Peter':         { dated: 'c. 64–65 AD',        author: 'Peter',                          audience: 'Scattered Christians in Pontus, Galatia, Cappadocia, Asia & Bithynia (modern Turkey)' },
  '2 Peter':         { dated: 'c. 67 AD',           author: 'Peter',                          audience: 'General Christian audience' },
  '1 John':          { dated: 'c. 90–95 AD',        author: 'John the Apostle',               audience: 'General Christian audience' },
  '2 John':          { dated: 'c. 90–95 AD',        author: 'John the Apostle',               audience: 'A local church ("the elect lady")' },
  '3 John':          { dated: 'c. 90–95 AD',        author: 'John the Apostle',               audience: 'Gaius, an individual believer' },
  'Jude':            { dated: 'c. 65 AD',           author: 'Jude (brother of Jesus)',        audience: 'General Christian audience' },
  'Revelation':      { dated: 'c. 95 AD',           author: 'John the Apostle',               audience: 'The seven churches of Asia Minor (modern western Turkey)' },
};

function updateBookInfo(bookName) {
  const info = BOOK_INFO[bookName];
  const btn  = document.getElementById('book-info-btn');
  if (!btn) return;
  if (!info) { btn.style.display = 'none'; return; }
  btn.style.display = 'flex';
  document.getElementById('book-info-name').textContent    = bookName;
  document.getElementById('book-info-dated').textContent   = info.dated;
  document.getElementById('book-info-author').textContent  = info.author;
  document.getElementById('book-info-audience').textContent = info.audience;
}

function toggleBookInfo() {
  document.getElementById('book-info-btn').classList.toggle('open');
}

// Close book info popup when clicking elsewhere
document.addEventListener('click', e => {
  const btn = document.getElementById('book-info-btn');
  if (btn && !btn.contains(e.target)) btn.classList.remove('open');
});

// ── DICTIONARY ───────────────────────────────────────────────────────────────

  async function loadDictionaryData(source) {
    if (DICT_CACHE[source]) return DICT_CACHE[source];
    const res = await fetch(`/${source}.json`);
    if (!res.ok) throw new Error(`Failed to load dictionary: ${source}`);
    DICT_CACHE[source] = await res.json();
    return DICT_CACHE[source];
  }

  function toggleDictionaryMode() {
    dictMode ? closeDictionaryPanel() : openDictionaryWith(currentDictionary);
  }

  function renderDictTabs() {
    const row = document.getElementById('dict-tab-row');
    if (!row) return;
    row.innerHTML = '';
    for (const [key, label] of Object.entries(DICT_SOURCE_NAMES)) {
      const btn = document.createElement('button');
      btn.className = 'dict-tab' + (key === currentDictionary ? ' active' : '');
      btn.textContent = DICT_TAB_LABELS[key] || label;
      btn.title = label;
      btn.addEventListener('click', () => switchDictTab(key));
      row.appendChild(btn);
    }
    // If the tabs ever outgrow the panel the row scrolls; keep the active one visible.
    const active = row.querySelector('.dict-tab.active');
    if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function switchDictTab(source) {
    if (source === currentDictionary) return;
    currentDictionary = source;
    renderDictTabs();
    if (dictCurrentEntry) {
      showDictionaryEntry(dictCurrentEntry);
    } else {
      const q = document.getElementById('dict-search-input').value.trim();
      q ? searchDictionary(q) : renderDictionaryChapterTerms();
    }
  }

  function openDictionaryWith(source) {
    currentDictionary = source;
    openDictionaryPanel();
  }

  function openDictionaryPanel() {
    dictMode = true;
    document.getElementById('dictionary-panel').classList.add('visible');
    document.body.classList.add('dict-open');
    document.getElementById('btn-dictionary').classList.add('active');
    document.getElementById('dict-search-input').value = '';
    document.getElementById('dict-search-clear').style.display = 'none';
    document.getElementById('dict-nav-back').style.display = 'none';
    dictCurrentEntry = null;
    renderDictTabs();
    renderDictionaryChapterTerms();
  }

  function closeDictionaryPanel() {
    dictMode = false;
    document.getElementById('dictionary-panel').classList.remove('visible');
    document.body.classList.remove('dict-open');
    document.getElementById('btn-dictionary').classList.remove('active');
  }

  function closeDictionaryDropdown() {
    document.getElementById('dictionary-dropdown-menu')?.classList.remove('open');
    document.getElementById('btn-dictionary-dropdown')?.classList.remove('active');
  }

  function toggleDictionaryDropdown(e) {
    e.stopPropagation();
    const menu  = document.getElementById('dictionary-dropdown-menu');
    const arrow = document.getElementById('btn-dictionary-dropdown');
    const isOpen = menu.classList.contains('open');
    if (!isOpen) { closeParallelDropdown(); closeCommentaryDropdown(); }
    menu.classList.toggle('open', !isOpen);
    arrow.classList.toggle('active', !isOpen);
  }

  function debounceDictSearch(val) {
    clearTimeout(dictSearchTimer);
    document.getElementById('dict-search-clear').style.display = val ? 'block' : 'none';
    dictSearchTimer = setTimeout(() => {
      if (val.trim()) {
        searchDictionary(val.trim());
      } else {
        document.getElementById('dict-nav-back').style.display = 'none';
        dictCurrentEntry = null;
        renderDictionaryChapterTerms();
      }
    }, 220);
  }

  function clearDictSearch() {
    document.getElementById('dict-search-input').value = '';
    document.getElementById('dict-search-clear').style.display = 'none';
    document.getElementById('dict-nav-back').style.display = 'none';
    dictCurrentEntry = null;
    renderDictionaryChapterTerms();
  }

  async function renderDictionaryChapterTerms() {
    const body = document.getElementById('dict-panel-body');
    body.innerHTML = '<div class="state-msg"><div class="spinner"></div><p>Loading…</p></div>';
    try {
      const [data, verses] = await Promise.all([
        loadDictionaryData(currentDictionary),
        fetchChapter(currentBook, currentChapter, currentTranslation)
      ]);
      const seen = new Set();
      const matches = [];
      for (const v of verses) {
        const words = (v.text || '').match(/[A-Za-z’'-]{3,}/g) || [];
        for (const w of words) {
          const key = w.toUpperCase().replace(/[’']/g, '');
          if (!seen.has(key) && data[key]) {
            seen.add(key);
            matches.push({ key, topic: data[key].topic });
          }
        }
      }
      body.innerHTML = '';
      if (!matches.length) {
        body.innerHTML = '<div class="state-msg"><p>No dictionary entries found for terms in this chapter.</p></div>';
        return;
      }
      const head = document.createElement('div');
      head.className = 'dict-list-section-head';
      head.textContent = `Terms in ${currentBook.name} ${currentChapter}`;
      body.appendChild(head);
      matches.forEach(m => {
        const btn = document.createElement('button');
        btn.className = 'dict-list-item';
        btn.textContent = m.topic;
        btn.addEventListener('click', () => showDictionaryEntry(m.key));
        body.appendChild(btn);
      });
    } catch (e) {
      body.innerHTML = '<div class="state-msg"><p>Failed to load dictionary.</p></div>';
    }
  }

  async function searchDictionary(query) {
    const body = document.getElementById('dict-panel-body');
    body.innerHTML = '<div class="state-msg"><div class="spinner"></div></div>';
    document.getElementById('dict-nav-back').style.display = 'none';
    dictCurrentEntry = null;
    try {
      const data = await loadDictionaryData(currentDictionary);
      const q = query.toUpperCase();
      const results = Object.entries(data)
        .filter(([k]) => k.startsWith(q))
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(0, 100);
      body.innerHTML = '';
      if (!results.length) {
        body.innerHTML = `<div class="state-msg"><p>No entries matching “${query}”.</p></div>`;
        return;
      }
      results.forEach(([k, v]) => {
        const btn = document.createElement('button');
        btn.className = 'dict-list-item';
        btn.textContent = v.topic;
        btn.addEventListener('click', () => showDictionaryEntry(k));
        body.appendChild(btn);
      });
    } catch (e) {
      body.innerHTML = '<div class="state-msg"><p>Failed to load dictionary.</p></div>';
    }
  }

  async function showDictionaryEntry(key) {
    const body = document.getElementById('dict-panel-body');
    body.innerHTML = '<div class="state-msg"><div class="spinner"></div></div>';
    document.getElementById('dict-nav-back').style.display = 'block';
    dictCurrentEntry = key;
    try {
      const data = await loadDictionaryData(currentDictionary);
      const entry = data[key];
      if (!entry) { body.innerHTML = '<div class="state-msg"><p>Entry not found.</p></div>'; return; }
      body.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'dict-entry';
      const title = document.createElement('div');
      title.className = 'dict-entry-title';
      title.textContent = entry.topic;
      const content = document.createElement('div');
      content.className = 'dict-entry-body';
      content.innerHTML = entry.body;
      wrap.appendChild(title);
      wrap.appendChild(content);
      body.appendChild(wrap);
      body.scrollTop = 0;
    } catch (e) {
      body.innerHTML = '<div class="state-msg"><p>Failed to load entry.</p></div>';
    }
  }

  // Nave's Topical Bible links: verse references jump to the passage, "See X" opens that topic
  document.addEventListener('click', async e => {
    const ref = e.target.closest && e.target.closest('a.dict-ref');
    if (ref) {
      e.preventDefault();
      const [book, chapter, verse] = (ref.dataset.r || '').split('|');
      if (!book) return;
      goToXref(book, chapter, verse);
      if (window.innerWidth < 900) closeDictionaryPanel();
      return;
    }
    const see = e.target.closest && e.target.closest('a.dict-see');
    if (!see) return;
    e.preventDefault();
    const key = see.dataset.key;
    try {
      const data = await loadDictionaryData(currentDictionary);
      const head = key.split(',')[0];
      const keys = data[key] ? null : Object.keys(data);
      const hit = data[key] ? key
        : keys.find(k => k.startsWith(key + ' ('))            // ISBE: "ABI" -> "ABI (1)"
        || keys.find(k => k.startsWith(head + ','))           // Nave: "PRIEST, HIGH" -> "PRIEST, ..."
        || (data[head] ? head : null);
      if (hit) { showDictionaryEntry(hit); return; }
    } catch (err) { /* fall through to search */ }
    const input = document.getElementById('dict-search-input');
    if (input) input.value = key.split(',')[0];
    searchDictionary(key.split(',')[0]);
  });

  function dictNavBack() {
    dictCurrentEntry = null;
    document.getElementById('dict-nav-back').style.display = 'none';
    const q = document.getElementById('dict-search-input').value.trim();
    q ? searchDictionary(q) : renderDictionaryChapterTerms();
  }

  async function loadDictInStrongs(el) {
    if (!el) return;
    const word = activeStrongsWord?.textContent?.trim();
    if (!word) { el.innerHTML = '<p class="strongs-no-result">No word selected.</p>'; return; }
    el.innerHTML = '<div class="strongs-loading">Loading…</div>';
    try {
      const data = await loadDictionaryData(currentDictionary);
      const key  = word.toUpperCase().replace(/[^A-Z0-9]/g, '');
      const entry = data[key];
      if (!entry) {
        const safeWord = word.replace(/'/g, "\\'");
        el.innerHTML = `<div class="strongs-no-result" style="padding:16px 18px">No entry for <strong>${word}</strong> in ${DICT_SOURCE_NAMES[currentDictionary]}.</div>
          <div style="padding:0 18px"><button class="dict-open-full-btn" onclick="openDictionaryWith('${currentDictionary}'); document.getElementById('dict-search-input').value='${safeWord}'; debounceDictSearch('${safeWord}')">Search dictionary →</button></div>`;
        return;
      }
      el.innerHTML = `<div style="padding:16px 18px 40px">
        <div class="dict-entry-title">${entry.topic}</div>
        <div class="dict-entry-body">${entry.body}</div>
        <button class="dict-open-full-btn" onclick="openDictionaryWith('${currentDictionary}'); showDictionaryEntry('${key}')">Open in Dictionary →</button>
        </div>`;
    } catch (e) {
      el.innerHTML = '<p class="strongs-no-result" style="padding:16px">Failed to load dictionary.</p>';
    }
  }

  // ── Strong's Panel ──
// ── Manuscript data ───────────────────────────────────────────────────────────
// ── Commentary data ───────────────────────────────────────────────────────────
const COMMENTARY_INFO = {
  'matthew-henry': {
    name:   "Matthew Henry's Commentary",
    abbr:   'MHC',
    author: 'Matthew Henry (1662–1714)',
    year:   '1706–1714',
    body:   `Matthew Henry was a Welsh Nonconformist minister whose Commentary on the Whole Bible stands as one of the most widely read devotional commentaries in the history of the English church. Working at chapter level across the entire canon, Henry brings pastoral warmth, practical application, and a deep knowledge of scripture to bear on every passage. His commentary is not technical — he does not engage extensively with the original languages — but his ability to illuminate the spiritual and moral significance of a passage for the ordinary reader remains unsurpassed among public domain works. Written between 1706 and 1714 and completed by others after his death, it has never been out of print.`,
  },
  'adam-clarke': {
    name:   "Adam Clarke's Commentary",
    abbr:   'ACC',
    author: 'Adam Clarke (1760–1832)',
    year:   '1810–1826',
    body:   `Adam Clarke was a British Methodist theologian and one of the most learned biblical scholars of his generation. His Commentary on the Bible, published in eight volumes between 1810 and 1826, is a work of formidable scholarship — engaging extensively with the Hebrew and Greek texts, ancient manuscripts, early church fathers, and the full range of classical and oriental sources available to him. Clarke's commentary operates at the verse level and is especially valued for its philological depth and its willingness to engage with textual difficulty rather than smooth it over. It remains the most technically rigorous of the major public domain commentaries.`,
  },
  'jamieson-fausset-brown': {
    name:   'Jamieson, Fausset & Brown',
    abbr:   'JFB',
    author: 'Robert Jamieson, A.R. Fausset & David Brown',
    year:   '1871',
    body:   `The Commentary Critical and Explanatory on the Whole Bible by Robert Jamieson, A.R. Fausset, and David Brown was published in 1871 as a collaborative work combining critical scholarship with practical exposition. Jamieson handled the Old Testament historical books, Fausset the poetry and prophets, and Brown the New Testament. Operating at the verse level across the entire canon, JFB occupies a middle ground between Henry's pastoral accessibility and Clarke's technical depth — informed by the original languages and the textual criticism of its era, but written with the minister and educated layperson in mind. It is widely regarded as one of the finest single-volume commentaries in the public domain.`,
  },
  'john-gill': {
    name:   "John Gill's Exposition",
    abbr:   'JGE',
    author: 'John Gill (1697–1771)',
    year:   '1746–1763',
    body:   `John Gill was an English Baptist minister and one of the most prolific biblical scholars of the eighteenth century. His Exposition of the Bible, published between 1746 and 1763, is a monumental verse-by-verse commentary covering the entire canon. Gill was a formidable Hebraist and Greek scholar, and his commentary engages extensively with the rabbinic literature, Talmud, Targums, and patristic sources — drawing connections between the Old and New Testaments with a thoroughness unmatched by most of his contemporaries. While his Calvinist theological commitments are evident throughout, his philological and historical learning remains of enduring value for serious students of scripture.`,
  },
  'keil-delitzsch': {
    name:   'Keil & Delitzsch OT Commentary',
    abbr:   'K&D',
    author: 'Carl Friedrich Keil (1807–1888) & Franz Delitzsch (1813–1890)',
    year:   '1861–1875',
    body:   `The Commentary on the Old Testament by Carl Friedrich Keil and Franz Delitzsch is the pre-eminent scholarly OT commentary in the public domain. Published in ten volumes between 1861 and 1875, it represents the summit of nineteenth-century German evangelical biblical scholarship. Both authors were accomplished Hebraists — Keil specialising in the historical and prophetic books, Delitzsch in the poetic and wisdom literature — and their work engages rigorously with the Hebrew text, ancient Near Eastern context, and the full tradition of critical scholarship. It covers the Old Testament only. For those engaged in serious OT word study alongside the interlinear, this commentary is without peer among freely available resources.`,
  },
  'tyndale': {
    name:   'Tyndale Open Study Notes',
    abbr:   'TOSN',
    author: 'Tyndale House, Cambridge',
    year:   'Contemporary',
    body:   `The Tyndale Open Study Notes are a contemporary set of scholarly study notes produced by Tyndale House, Cambridge — the same institution responsible for the SBLGNT critical Greek New Testament and the STEPBible dataset. Published under a Creative Commons BY-SA 4.0 licence, they represent the most modern resource in this collection. Concise and accessible, they are written for the educated reader rather than the specialist, offering context, structure, and key theological observations chapter by chapter. Their contemporary scholarship makes them a useful complement to the older devotional and critical commentaries.`,
  },
};

// ── Book codes for helloao API ────────────────────────────────────────────────
const HELLOAO_BOOK_CODES = [
  'GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA','1KI','2KI',
  '1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO','ECC','SNG','ISA','JER',
  'LAM','EZK','DAN','HOS','JOL','AMO','OBA','JON','MIC','NAH','HAB','ZEP',
  'HAG','ZEC','MAL',
  'MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH','PHP','COL',
  '1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS','1PE','2PE','1JN','2JN',
  '3JN','JUD','REV'
];

function getHelloaoBookCode(bookName) {
  const idx = BOOKS.findIndex(b => b.name === bookName);
  return idx >= 0 ? HELLOAO_BOOK_CODES[idx] : null;
}

// ── Commentary state ──────────────────────────────────────────────────────────
let commentaryMode       = false;
let currentCommentary    = null;
const COMMENTARY_CACHE   = {};
// Local commentaries — full parsed JSON cached per key to avoid re-fetching
const LOCAL_COMMENTARY_FULL = {};
const LOCAL_COMMENTARIES = new Set(['adam-clarke', 'matthew-henry', 'jamieson-fausset-brown']);

  const LOCAL_DICTIONARIES = new Set(['eastons', 'smiths', 'hitchcock', 'fausset', 'nave', 'isbe']);
  const DICT_CACHE          = {};
  const DICT_SOURCE_NAMES   = { eastons: "Easton's (1897)", smiths: "Smith's (1863)", hitchcock: "Hitchcock's Names (1869)", fausset: "Fausset's (1888)", nave: "Nave's Topics (1896)", isbe: "Intl. Standard Bible Encyclopedia (1915)" };
  // Short labels for the tab row (full names, with years, stay in DICT_SOURCE_NAMES and as tooltips)
  const DICT_TAB_LABELS     = { eastons: "Easton's", smiths: "Smith's", hitchcock: "Hitchcock's", fausset: "Fausset's", nave: "Nave's", isbe: "ISBE" };
  let currentDictionary = 'eastons';
  let dictMode          = false;
  let dictSearchTimer   = null;
  let dictCurrentEntry  = null;

const MANUSCRIPTS = {
  'masoretic': {
    name: 'Masoretic Text (WLC)',
    body: 'The Westminster Leningrad Codex (1008 AD) is the oldest complete manuscript of the Hebrew Bible, held at the Russian National Library in St Petersburg. It forms the basis of the Biblia Hebraica Stuttgartensia and underpins virtually every Old Testament translation in Protestant Christianity. Its text was preserved and transmitted by the Masoretes — Jewish scribal scholars who added vowel pointing and cantillation marks to the consonantal Hebrew text between the 6th and 10th centuries AD.'
  },
  'textus-receptus': {
    name: 'Textus Receptus',
    body: 'The "Received Text" — a compiled Greek New Testament first produced by Desiderius Erasmus in 1516 from a small number of Byzantine manuscripts, subsequently revised by Stephanus (1550) and Beza (1565). It stands in the Byzantine manuscript tradition and formed the textual basis of the KJV, YLT, and RVR09 New Testaments. The name derives from the 1633 Elzevir edition preface claiming the text was "received by all."'
  },
  'westcott-hort': {
    name: 'Westcott-Hort Critical Text',
    body: 'A critical edition of the Greek New Testament published in 1881 by Cambridge scholars Brooke Foss Westcott and Fenton John Anthony Hort. It prioritised the Alexandrian manuscript tradition — principally Codex Sinaiticus (Sinai, 4th c. AD, held at the British Library) and Codex Vaticanus (Vatican Library, 4th c. AD) — judging these to be the earliest and most reliable witnesses. It formed the textual basis of the ASV New Testament and shaped most modern critical editions.'
  },
  'na28': {
    name: 'Nestle-Aland / UBS Critical Text',
    body: 'The Nestle-Aland Novum Testamentum Graece (28th edition, 2012) and the United Bible Societies Greek New Testament are the standard critical editions used by modern translators. They weigh the earliest surviving manuscripts, chiefly the Alexandrian witnesses (Codex Sinaiticus and Codex Vaticanus, 4th c. AD) and the papyri, against the wider manuscript tradition, and note significant variants in an apparatus. Used as the New Testament basis of the Berean Standard Bible.'
  },
  'byzantine': {
    name: 'Byzantine Majority Text',
    body: 'A Greek New Testament tradition preserved across the majority of surviving manuscripts (over 5,000), reflecting the text as used and transmitted in Eastern Christianity from the 4th century onward. The Robinson-Pierpont edition (2018) is the standard modern critical edition of this tradition. Used as the textual basis of the WEB and LSV New Testaments.'
  },
  'bhs': {
    name: 'Biblia Hebraica Stuttgartensia (BHS)',
    body: 'A critical edition of the Hebrew Old Testament published by the Deutsche Bibelgesellschaft, based principally on the Leningrad Codex with critical apparatus noting textual variants. Standard reference text for modern Old Testament scholarship. Succeeded by the ongoing Biblia Hebraica Quinta (BHQ) project. Used as the textual basis of the WEB and LSV Old Testaments.'
  },
  'septuagint': {
    name: 'Septuagint (LXX) — Brenton',
    body: 'The ancient Greek translation of the Hebrew scriptures, produced in Alexandria between the 3rd and 1st centuries BC. Brenton\'s 1851 English translation draws principally from Codex Vaticanus (Vatican Library, 4th c. AD) with reference to Codex Alexandrinus (British Library, 5th c. AD). The Septuagint was the primary Bible of the early church and is quoted throughout the New Testament, frequently differing from the Masoretic Hebrew text.'
  }
};

const TRANSLATION_MANUSCRIPTS = {
  nkjv:  { ot: 'masoretic',     nt: 'textus-receptus' },
  kjvs:  { ot: 'masoretic',     nt: 'textus-receptus' },
  asvs:  { ot: 'masoretic',     nt: 'westcott-hort'   },
  bsb:   { ot: 'masoretic',     nt: 'na28'            },
  web:   { ot: 'bhs',           nt: 'byzantine'       },
  webplus: { ot: 'bhs',         nt: 'byzantine'       },
  lsv:   { ot: 'bhs',           nt: 'byzantine'       },
  ylt:   { ot: 'masoretic',     nt: 'textus-receptus' },
  lxxe:  { ot: 'septuagint',    nt: null              },
  rvr09: { ot: 'masoretic',     nt: 'textus-receptus' },
};

// Maps manuscript key → TAGNT edition code used in the `e` field of greek-nt.json
const MANUSCRIPT_EDITION = {
  'textus-receptus': 'TR',
  'westcott-hort':   'WH',
  'byzantine':       'Byz',
  'na28':            'NA28',
  'sblgnt':          'SBL',
};

// Returns the TAGNT edition code to filter by for the current translation's NT
function getNTEdition(translation) {
  const msKey = TRANSLATION_MANUSCRIPTS[translation]?.nt;
  return msKey ? (MANUSCRIPT_EDITION[msKey] || 'TR') : 'TR';
}

// Filter a verse's word array to only include words present in the target edition.
// Words with no editions field (e.g. Hebrew) are always included.
function filterByEdition(words, edition) {
  if (!edition) return words;
  return words.filter(w => !w.e || w.e.length === 0 || w.e.includes(edition));
}

// ── Interlinear cache & loader ─────────────────────────────────────────────────
const INTERLINEAR_CACHE = {};

async function loadInterlinear(lang) {
  if (INTERLINEAR_CACHE[lang]) return INTERLINEAR_CACHE[lang];
  const file = lang === 'hebrew' ? 'hebrew.json' : 'greek-nt.json';
  const res  = await fetch(file);
  if (!res.ok) throw new Error(`Could not load ${file}`);
  INTERLINEAR_CACHE[lang] = await res.json();
  return INTERLINEAR_CACHE[lang];
}

function getInterlinearLang(testament) {
  return testament === 'nt' ? 'greek' : 'hebrew';
}

// ── Manuscript bar ─────────────────────────────────────────────────────────────
function updateManuscriptBar(translation, testament) {
  const map  = TRANSLATION_MANUSCRIPTS[translation];
  if (!map) return;
  const key  = testament === 'nt' ? map.nt : map.ot;
  const ms   = key ? MANUSCRIPTS[key] : null;
  const name = document.getElementById('manuscript-bar-name');
  const btn  = document.getElementById('manuscript-info-btn');
  if (!ms) {
    if (name) name.textContent = '—';
    if (btn)  btn.style.visibility = 'hidden';
    return;
  }
  if (name) name.textContent = ms.name;
  if (btn) {
    btn.style.visibility = 'visible';
    const title = document.getElementById('manuscript-popup-title');
    const body  = document.getElementById('manuscript-popup-body');
    if (title) title.textContent = ms.name;
    if (body)  body.textContent  = ms.body;
  }
}

function toggleManuscriptInfo() {
  const btn = document.getElementById('manuscript-info-btn');
  if (btn) btn.classList.toggle('open');
}

document.addEventListener('click', e => {
  const btn = document.getElementById('manuscript-info-btn');
  if (btn && !btn.contains(e.target)) btn.classList.remove('open');
});

// ── Interlinear renderer ───────────────────────────────────────────────────────
async function renderInterlinearColumn(colEl, bookNum, chapter, lang, edition) {
  const data = await loadInterlinear(lang);
  const chData = data?.[bookNum]?.[chapter];
  if (!chData) {
    colEl.innerHTML += '<div class="state-msg"><p>Interlinear data unavailable for this chapter.</p></div>';
    return;
  }

  const isHeb = lang === 'hebrew';

  Object.entries(chData)
    .sort((a, b) => parseInt(a[0]) - parseInt(b[0]))
    .forEach(([vs, rawWords]) => {
      const words = filterByEdition(rawWords, edition);
      const block = document.createElement('div');
      block.className = 'interlinear-verse-block';
      block.dataset.align = vs;

      const num = document.createElement('span');
      num.className = 'interlinear-verse-num';
      num.textContent = vs;
      block.appendChild(num);

      const wordsEl = document.createElement('div');
      wordsEl.className = 'interlinear-words';

      words.forEach(word => {
        if (!word.w) return;
        const wEl = document.createElement('div');
        wEl.className = 'interlinear-word';
        if (word.s) wEl.dataset.strongs = word.s;

        // Original language text
        const orig = document.createElement('span');
        orig.className = 'interlinear-orig' + (isHeb ? ' hebrew' : '');
        orig.textContent = word.w;
        wEl.appendChild(orig);

        // Transliteration
        if (word.t) {
          const tl = document.createElement('span');
          tl.className = 'interlinear-translit';
          tl.textContent = word.t;
          wEl.appendChild(tl);
        }

        // Gloss
        const gl = document.createElement('span');
        gl.className = 'interlinear-gloss';
        gl.textContent = word.g || '';
        wEl.appendChild(gl);

        // Morphology tooltip
        if (word.m) {
          const tip = document.createElement('span');
          tip.className = 'interlinear-morph-tip';
          tip.textContent = word.m;
          wEl.appendChild(tip);
        }

        // Click → Strong's panel
        if (word.s) {
          wEl.addEventListener('click', e => {
            e.stopPropagation();
            showStrongsPanel(word.s, wEl);
          });
        }

        wordsEl.appendChild(wEl);
      });

      block.appendChild(wordsEl);
      colEl.appendChild(block);
    });
}

// ── Update parallel dropdown based on current testament ───────────────────────
let activeStrongsWord = null;

function closeStrongsPanel() {
  document.getElementById('strongs-panel').classList.remove('visible');
  document.body.classList.remove('strongs-open');
  if (activeStrongsWord) {
    activeStrongsWord.classList.remove('active');
    activeStrongsWord = null;
  }
}

// Normalise a Strong's number to the format BDBT expects: H430, G3056
function normaliseStrongs(raw) {
  if (!raw) return raw;
  raw = raw.trim();
  // Already clean e.g. H430 G3056
  if (/^[HG]\d+$/i.test(raw)) return raw.toUpperCase();
  // Has prefix but with leading zeros: H0430 → H430
  let m = raw.match(/^([HGhg])0*(\d+)/);
  if (m) return m[1].toUpperCase() + m[2];
  // Bare number (bolls.life format) — add H for OT, G for NT
  if (/^\d+$/.test(raw)) {
    const prefix = currentBook.testament === 'nt' ? 'G' : 'H';
    return prefix + raw;
  }
  return raw;
}

// Cache for BDB/Thayer's lookups
const bdbtCache = {};

// ── Lexicon data (lazy-loaded JSON; was embedded in this file) ──
// Fetched on first use of the matching Strong's tab, then cached by the
// service worker. A failed fetch clears its promise so the next tap retries.
const LEXICON_FILES = { strongs: '/strongs-data.json', ubs: '/ubs-data.json', dodson: '/dodson-data.json' };
const LEXICON_RENDERERS = { strongs: renderStrongsEntry, ubs: renderUBSEntry, dodson: renderDodsonEntry };
const LEXICON_PROMISES = {};

function loadLexicon(key) {
  if (!LEXICON_PROMISES[key]) {
    LEXICON_PROMISES[key] = fetch(LEXICON_FILES[key])
      .then(res => { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
      .catch(err => { delete LEXICON_PROMISES[key]; throw err; });
  }
  return LEXICON_PROMISES[key];
}

// Fill the panel for a lexicon tab (strongs / ubs / dodson) once per open entry.
function ensureLexiconTab(tab, clean) {
  const render = LEXICON_RENDERERS[tab];
  if (!render) return;
  const panel = document.querySelector('#strongs-body .strongs-tab-panel[data-tab="' + tab + '"]');
  if (!panel || panel.dataset.filled === '1') return;
  // Dodson covers NT Greek only — no data needed to say so.
  if (tab === 'dodson' && !clean.startsWith('G')) {
    panel.dataset.filled = '1';
    panel.innerHTML = render(clean);
    return;
  }
  panel.dataset.filled = '1';
  panel.innerHTML = '<div class="strongs-loading">Loading…</div>';
  loadLexicon(tab).then(data => {
    if (!panel.isConnected) return; // panel was closed or replaced by another word
    panel.innerHTML = render(clean, data);
  }).catch(() => {
    panel.dataset.filled = '';
    if (!panel.isConnected) return;
    panel.innerHTML = '<p class="strongs-error">Could not load this lexicon. Check your connection, then switch tabs to retry.</p>';
  });
}

function renderStrongsEntry(clean, data) {
  const prefix = clean[0].toUpperCase();
  const dict = data[prefix];
  if (!dict) return `<p class="strongs-error">No data for prefix ${prefix}.</p>`;
  const e = dict[clean];
  if (!e) return `<p class="strongs-error">No entry found for ${clean}.</p>`;
  return `
    <div class="strongs-header">
      <span class="strongs-num">${clean}</span>
      ${e.l ? `<span class="strongs-lexeme">${e.l}</span>` : ''}
      ${e.x ? `<span class="strongs-translit">${e.x}</span>` : ''}
      ${e.p ? `<span class="strongs-pron">${e.p}</span>` : ''}
    </div>
    ${e.v ? `<div class="strongs-short" style="color:var(--charcoal-light);font-style:italic">${e.v}</div>` : ''}
    ${e.d ? `<div class="strongs-short">${e.d}</div>` : ''}
    ${e.k ? `<div class="strongs-def"><strong>KJV usage:</strong> ${e.k}</div>` : ''}
  `;
}

function renderDodsonEntry(clean, data) {
  if (!clean.startsWith('G')) {
    return '<p class="strongs-error" style="color:var(--charcoal-light)">Dodson covers NT Greek only (G numbers).</p>';
  }
  const e = data[clean];
  if (!e) return '<p class="strongs-error">No Dodson entry for ' + clean + '.</p>';
  return `
    <div class="strongs-header">
      <span class="strongs-num">${clean}</span>
      ${e.l ? `<span class="strongs-lexeme">${e.l}</span>` : ''}
    </div>
    ${e.b ? `<div class="strongs-short">${e.b}</div>` : ''}
    ${e.d ? `<div class="strongs-def">${e.d}</div>` : ''}
  `;
}

function renderUBSEntry(clean, data) {
  const prefix = clean[0].toUpperCase();
  const dict = data[prefix];
  if (!dict) return '<p class="strongs-error">No UBS data for prefix ' + prefix + '.</p>';
  const e = dict[clean];
  if (!e) return '<p class="strongs-error">No UBS entry for ' + clean + '.</p>';
  const senses = e.senses || [];
  const sensesHtml = senses.map((s, i) => `
    <div style="margin-bottom:10px;${i > 0 ? 'padding-top:10px;border-top:1px solid var(--line)' : ''}">
      ${s.g && s.g.length ? `<div style="font-weight:700;color:var(--green-dark);margin-bottom:4px">${s.g.join(', ')}</div>` : ''}
      ${s.s ? `<div class="strongs-def">${s.s}</div>` : ''}
    </div>
  `).join('');
  return `
    <div class="strongs-header">
      <span class="strongs-num">${clean}</span>
      ${e.l ? `<span class="strongs-lexeme">${e.l}</span>` : ''}
    </div>
    ${sensesHtml || '<p class="strongs-error">No senses available.</p>'}
  `;
}

async function loadBDBT(clean, container) {
  if (bdbtCache[clean]) { container.innerHTML = bdbtCache[clean]; return; }
  container.innerHTML = '<div class="strongs-loading">Loading…</div>';
  try {
    const res = await fetch(`https://bolls.life/dictionary-definition/BDBT/${encodeURIComponent(clean)}/`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data.length) { container.innerHTML = `<p class="strongs-error">No BDB/Thayer's entry for ${clean}.</p>`; return; }
    const e = data[0];
    const html = `
      <div class="strongs-header">
        <span class="strongs-num">${clean}</span>
        ${e.lexeme          ? `<span class="strongs-lexeme">${e.lexeme}</span>` : ''}
        ${e.transliteration ? `<span class="strongs-translit">${e.transliteration}</span>` : ''}
        ${e.pronunciation   ? `<span class="strongs-pron">${e.pronunciation}</span>` : ''}
      </div>
      ${e.short_definition ? `<div class="strongs-short">${e.short_definition}</div>` : ''}
      ${e.definition       ? `<div class="strongs-def">${e.definition}</div>` : ''}
    `;
    bdbtCache[clean] = html;
    container.innerHTML = html;
  } catch(err) {
    container.innerHTML = `<p class="strongs-error">Could not load BDB/Thayer's. (${err.message})</p>`;
  }
}

let activeStrongsTab = 'strongs';

function switchStrongsTab(tab, clean) {
  activeStrongsTab = tab;
  document.getElementById('strongs-tabs-row')
    .querySelectorAll('.strongs-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  document.getElementById('strongs-body')
    .querySelectorAll('.strongs-tab-panel').forEach(p => p.classList.toggle('active', p.dataset.tab === tab));
  // Scroll body back to top on tab switch
  document.getElementById('strongs-body').scrollTop = 0;
  ensureLexiconTab(tab, clean);
  if (tab === 'bdbt') {
    loadBDBT(clean, document.getElementById('bdbt-content'));
  }
  if (tab === 'dict') {
    loadDictInStrongs(document.getElementById('strongs-dict-content'));
  }
}

async function showStrongsPanel(num, wordEl) {
  if (activeStrongsWord === wordEl) { closeStrongsPanel(); return; }
  if (activeStrongsWord) activeStrongsWord.classList.remove('active');
  activeStrongsWord = wordEl;
  wordEl.classList.add('active');

  const clean = normaliseStrongs(num);
  const panel = document.getElementById('strongs-panel');
  const tabsRow = document.getElementById('strongs-tabs-row');
  const body = document.getElementById('strongs-body');
  panel.classList.add('visible');
  document.body.classList.add('strongs-open');

  // Render tabs into fixed header
  tabsRow.innerHTML = `
    <button class="strongs-tab${activeStrongsTab === 'strongs' ? ' active' : ''}" data-tab="strongs"
      onclick="switchStrongsTab('strongs','${clean}')">Strong's</button>
    <button class="strongs-tab${activeStrongsTab === 'bdbt' ? ' active' : ''}" data-tab="bdbt"
      onclick="switchStrongsTab('bdbt','${clean}')">BDB/Thayer's</button>
    <button class="strongs-tab${activeStrongsTab === 'ubs' ? ' active' : ''}" data-tab="ubs"
      onclick="switchStrongsTab('ubs','${clean}')">UBS</button>
    <button class="strongs-tab${activeStrongsTab === 'dodson' ? ' active' : ''}" data-tab="dodson"
      onclick="switchStrongsTab('dodson','${clean}')">Dodson</button>
    <button class="strongs-tab${activeStrongsTab === 'dict' ? ' active' : ''}" data-tab="dict"
      onclick="switchStrongsTab('dict','${clean}')">Dict.</button>
  `;

  // Render tab panels into scrollable body
  body.innerHTML = `
    <div class="strongs-tab-panel${activeStrongsTab === 'strongs' ? ' active' : ''}" data-tab="strongs">
    </div>
    <div class="strongs-tab-panel${activeStrongsTab === 'bdbt' ? ' active' : ''}" data-tab="bdbt" id="bdbt-content">
      <div class="strongs-loading">Click BDB/Thayers to load.</div>
    </div>
    <div class="strongs-tab-panel${activeStrongsTab === 'ubs' ? ' active' : ''}" data-tab="ubs">
    </div>
    <div class="strongs-tab-panel${activeStrongsTab === 'dodson' ? ' active' : ''}" data-tab="dodson">
    </div>
    <div class="strongs-tab-panel${activeStrongsTab === 'dict' ? ' active' : ''}" data-tab="dict" id="strongs-dict-content">
      <div class="strongs-loading">Click Dict. to load.</div>
    </div>
  `;

  // Load the data for whichever tab is showing (others load when switched to)
  ensureLexiconTab(activeStrongsTab, clean);
  // If BDB tab was last active, load it
  if (activeStrongsTab === 'bdbt') {
    loadBDBT(clean, document.getElementById('bdbt-content'));
  }
}

// ── Parse bolls.life Strong's HTML into tokens ──
// ── Strong's hover preview ──
// Mouse only: hovering a tagged word shows a short definition; click still opens the full panel.
// Touch devices have no hover, so they skip this and keep tap-to-open.
(function initStrongsHover() {
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let tip = null, timer = null, current = null;

  function ensureTip() {
    if (tip) return tip;
    tip = document.createElement('div');
    tip.className = 'strongs-hover';
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
    return tip;
  }
  function hide() {
    clearTimeout(timer);
    current = null;
    if (tip) tip.classList.remove('visible');
  }
  function add(parent, cls, text) {
    const el = document.createElement('span');
    el.className = cls; el.textContent = text; parent.appendChild(el); return el;
  }
  function show(word) {
    if (word.classList.contains('active')) return;   // its full panel is already open
    const clean = normaliseStrongs(word.dataset.strongs);
    if (!clean) return;
    loadLexicon('strongs').then(data => {
      if (current !== word || !word.isConnected) return;
      const e = data[clean[0].toUpperCase()]?.[clean];
      if (!e) return;
      const t = ensureTip();
      t.textContent = '';
      const head = document.createElement('div');
      head.className = 'strongs-hover-head';
      add(head, 'strongs-hover-num', clean);
      if (e.l) add(head, 'strongs-hover-lex', e.l);
      if (e.x) add(head, 'strongs-hover-tr', e.x);
      t.appendChild(head);
      const def = (e.d || e.v || e.k || '').trim();
      if (def) { const d = document.createElement('div'); d.className = 'strongs-hover-def'; d.textContent = def; t.appendChild(d); }
      const hint = document.createElement('div'); hint.className = 'strongs-hover-hint'; hint.textContent = 'Click for full entry'; t.appendChild(hint);
      // place below the word, flipping above / clamping to the viewport
      t.classList.add('visible');
      const r = word.getBoundingClientRect();
      const w = t.offsetWidth, h = t.offsetHeight;
      let left = Math.min(Math.max(8, r.left), window.innerWidth - w - 8);
      let top = r.bottom + 6;
      if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
      t.style.left = left + 'px';
      t.style.top = top + 'px';
    }).catch(() => {});
  }

  document.addEventListener('mouseover', ev => {
    const word = ev.target.closest && ev.target.closest('.strongs-word');
    if (!word || word === current) return;
    hide();
    current = word;
    timer = setTimeout(() => show(word), 250);
  });
  document.addEventListener('mouseout', ev => {
    const word = ev.target.closest && ev.target.closest('.strongs-word');
    if (word && word === current && !word.contains(ev.relatedTarget)) hide();
  });
  document.addEventListener('click', hide, true);
  document.addEventListener('scroll', hide, true);
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') hide(); });
})();

function parseStrongsHtml(html) {
  const div = document.createElement('div');
  div.innerHTML = html;
  const tokens = [];

  // Walk top-level children sequentially so we can look ahead
  // Handles two formats:
  //   Format A: <w src="H430">word</w>  (OSIS / w-tag)
  //   Format B: word<S>H430</S>         (inline S-tag after text)
  const nodes = Array.from(div.childNodes);

  // Recursively flatten nested elements into a flat list of {text, strongsTag?} pairs
  function flatten(nodeList) {
    const flat = [];
    const arr = Array.from(nodeList);
    let i = 0;
    while (i < arr.length) {
      const node = arr[i];
      const tag = node.nodeType === Node.ELEMENT_NODE ? node.tagName.toLowerCase() : null;

      if (tag === 'w') {
        // Format A: number is in an attribute
        let num = node.getAttribute('src') || node.getAttribute('lemma') ||
                  node.getAttribute('strong') || node.getAttribute('strongs') || '';
        num = num.replace(/^strong:/i, '').trim();
        const text = node.textContent;
        if (num && text.trim()) {
          flat.push({ type: 'word', text, strongs: num });
        } else {
          // w tag with no number — recurse into children
          flatten(node.childNodes).forEach(t => flat.push(t));
        }
        i++;
      } else if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent;
        // Peek ahead: is next sibling a Strong's number tag?
        const peek = arr[i + 1];
        const peekTag = peek?.nodeType === Node.ELEMENT_NODE ? peek.tagName.toLowerCase() : null;
        if (peek && ['s', 'wh', 'wg', 'strong'].includes(peekTag)) {
          // Format B: text node followed by <S>NUM</S>
          // The Strong's number applies only to the LAST word of the text node.
          // Everything before it is plain text.
          const num = peek.textContent.trim();
          const trimmed = text.trimEnd();
          const lastSpace = trimmed.lastIndexOf(' ');
          if (lastSpace >= 0) {
            const preceding = text.slice(0, lastSpace + 1); // plain text before tagged word
            const tagged = trimmed.slice(lastSpace + 1);    // the single tagged word
            if (preceding) flat.push({ type: 'text', text: preceding });
            if (tagged)    flat.push({ type: 'word', text: tagged, strongs: num });
          } else {
            // Whole text node is a single word — tag it
            if (trimmed) flat.push({ type: 'word', text: trimmed, strongs: num });
            else if (text) flat.push({ type: 'text', text });
          }
          i += 2; // consume both text node and Strong's tag
        } else {
          if (text) flat.push({ type: 'text', text });
          i++;
        }
      } else if (tag && ['s', 'wh', 'wg'].includes(tag)) {
        // Orphaned Strong's tag (already consumed above) — skip
        i++;
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        // Any other element — recurse into children
        flatten(node.childNodes).forEach(t => flat.push(t));
        i++;
      } else {
        i++;
      }
    }
    return flat;
  }

  return flatten(div.childNodes);
}

// ── Book number helper (1–66, matches download-bibles.js output) ──
function getBollsBookNum(book) {
  return BOOKS.indexOf(book) + 1;
}

// Strip HTML tags from bolls.life verse text
function stripHtml(html) {
  if (!html) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
}

// ── LOCAL translations (served from /bible/<key>.json) ──
// NKJV is intentionally excluded — it remains API-sourced via bolls.life (copyright)
const LOCAL_TRANSLATIONS = new Set(['web','webplus','kjv','asv','ylt','rvr09','lsv','lxxe','darby','kjvs','asvs','bsb']);

// A translation whose text comes from another translation's file. WEB+ shares web.json for now;
// give it its own file later by deleting its entry here (and adding webplus.json).
const TRANSLATION_SOURCE = { webplus: 'web' };
const sourceOf = t => TRANSLATION_SOURCE[t] || t;
// Translations that show the Doré plates (plates.json)
const PLATE_TRANSLATIONS = new Set(['webplus']);

// In-memory cache — each translation JSON is loaded once per session
const BIBLE_CACHE = {};

async function fetchLocalChapter(book, chapter, translation) {
  // Load the full translation file if not already cached
  if (!BIBLE_CACHE[translation]) {
    const src = sourceOf(translation);
    if (!BIBLE_CACHE[src]) {
      const res = await fetch(`${src}.json`);
      if (!res.ok) throw new Error(`Local file not found: ${src}.json`);
      BIBLE_CACHE[src] = await res.json();
    }
    BIBLE_CACHE[translation] = BIBLE_CACHE[src];   // same object, no second copy in memory
  }

  const bookNum = getBollsBookNum(book);
  const chapterData = BIBLE_CACHE[translation]?.[bookNum]?.[chapter];
  if (!chapterData || !Object.keys(chapterData).length) throw new Error('Chapter not found in local data');

  return Object.entries(chapterData)
    .map(([verseNum, val]) => {
      // Strong's translations store { t: plainText, h: rawHtml }
      if (val && typeof val === 'object' && val.t !== undefined) {
        return { verse: parseInt(verseNum), text: val.t != null ? val.t : '', rawHtml: val.h };
      }
      return { verse: parseInt(verseNum), text: val };
    })
    .sort((a, b) => a.verse - b.verse);
}

// ── Rate limiting queue for bolls.life API ──
let bollsRequestQueue = [];
let bollsInFlight = 0;
const MAX_BOLLS_INFLIGHT = 1; // Only 1 request at a time to avoid rate limiting
async function processBollsQueue() {
  if (bollsInFlight >= MAX_BOLLS_INFLIGHT || bollsRequestQueue.length === 0) return;
  bollsInFlight++;
  const { fn, resolve, reject } = bollsRequestQueue.shift();
  try {
    const result = await fn();
    resolve(result);
  } catch (e) {
    reject(e);
  } finally {
    bollsInFlight--;
    processBollsQueue();
  }
}
// Prefetch jobs are `low`: they queue behind every reader-initiated request.
function queueBollsRequest(fn, low, key) {
  return new Promise((resolve, reject) => {
    const job = { fn, resolve, reject, low: !!low, key };
    if (job.low) {
      bollsRequestQueue.push(job);
    } else {
      const i = bollsRequestQueue.findIndex(j => j.low);
      if (i === -1) bollsRequestQueue.push(job); else bollsRequestQueue.splice(i, 0, job);
    }
    processBollsQueue();
  });
}
// The reader asked for a chapter that is only waiting as a prefetch: move it to the front of the low jobs.
function promoteBollsJob(key) {
  const i = bollsRequestQueue.findIndex(j => j.key === key && j.low);
  if (i === -1) return;
  const job = bollsRequestQueue.splice(i, 1)[0];
  job.low = false;
  const first = bollsRequestQueue.findIndex(j => j.low);
  if (first === -1) bollsRequestQueue.push(job); else bollsRequestQueue.splice(first, 0, job);
}

// ── NKJV — bolls.life API (copyright — cannot self-host) ──
// Chapters already fetched this session (small LRU) and fetches still in flight, keyed "code:book:chapter".
const BOLLS_DONE = new Map();
const BOLLS_DONE_MAX = 40;
const BOLLS_PENDING = new Map();
let bollsPrefetchPausedUntil = 0;   // set after a 429 so background fetching backs off

function fetchBollsChapter(book, chapter, translation, opts) {
  const prefetch = !!(opts && opts.prefetch);
  const bookNum = getBollsBookNum(book);
  const key = translation + ':' + bookNum + ':' + chapter;
  if (BOLLS_DONE.has(key)) {
    const hit = BOLLS_DONE.get(key);
    BOLLS_DONE.delete(key); BOLLS_DONE.set(key, hit);   // refresh LRU position
    return Promise.resolve(hit);
  }
  if (BOLLS_PENDING.has(key)) {
    if (!prefetch) promoteBollsJob(key);
    return BOLLS_PENDING.get(key);
  }
  const p = fetchBollsChapterNow(bookNum, chapter, translation, prefetch, key)
    .then(verses => {
      BOLLS_DONE.set(key, verses);
      if (BOLLS_DONE.size > BOLLS_DONE_MAX) BOLLS_DONE.delete(BOLLS_DONE.keys().next().value);
      return verses;
    })
    .finally(() => BOLLS_PENDING.delete(key));
  BOLLS_PENDING.set(key, p);
  return p;
}

async function fetchBollsChapterNow(bookNum, chapter, translation, prefetch, key) {
  const code = BOLLS_CODE[translation] || translation.toUpperCase();
  const url = `https://bolls.life/get-chapter/${code}/${bookNum}/${chapter}/`;

  return queueBollsRequest(async () => {
    let retries = prefetch ? 1 : 3;   // a background fetch gets one try, never a backoff loop
    while (retries > 0) {
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (!Array.isArray(data) || !data.length) throw new Error('no verses');
        const verses = data.map(v => ({
          verse: v.verse,
          text: stripHtml(v.text).trim(),
          rawHtml: v.text
        }));
        // Write into BIBLE_CACHE so cross-reference lookups can find verse text
        if (!BIBLE_CACHE[translation]) BIBLE_CACHE[translation] = {};
        if (!BIBLE_CACHE[translation][bookNum]) BIBLE_CACHE[translation][bookNum] = {};
        const chCache = {};
        verses.forEach(v => { chCache[v.verse] = v.text; });
        BIBLE_CACHE[translation][bookNum][chapter] = chCache;
        return verses;
      } else if (res.status === 429) {
        bollsPrefetchPausedUntil = Date.now() + 60000;
        // Rate limited — wait and retry
        retries--;
        if (retries > 0) {
          const waitMs = Math.pow(2, 3 - retries) * 1000; // 1s, 2s, 4s
          await new Promise(r => setTimeout(r, waitMs));
        } else {
          throw new Error('bolls.life API rate limited — please try again in a moment');
        }
      } else {
        throw new Error(`bolls API error: ${res.status}`);
      }
    }
  }, prefetch, key);
}

// ── Predictive fetching ──
// Local translations hold every chapter in memory once their file is loaded, so only API-sourced
// text (NKJV) needs this. After a chapter renders, quietly fetch the next one, then the previous one
// (crossing book boundaries) so a swipe or arrow press is instant.
function adjacentChapters() {
  const out = [];
  const idx = BOOKS.indexOf(currentBook);
  if (currentChapter < currentBook.chapters) out.push({ book: currentBook, chapter: currentChapter + 1 });
  else if (idx < BOOKS.length - 1) out.push({ book: BOOKS[idx + 1], chapter: 1 });
  if (currentChapter > 1) out.push({ book: currentBook, chapter: currentChapter - 1 });
  else if (idx > 0) out.push({ book: BOOKS[idx - 1], chapter: BOOKS[idx - 1].chapters });
  return out;
}

function prefetchAdjacentChapters(token) {
  if (LOCAL_TRANSLATIONS.has(currentTranslation)) return;
  if (!navigator.onLine || Date.now() < bollsPrefetchPausedUntil) return;
  const conn = navigator.connection;
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) return;
  const t = currentTranslation;
  const run = async () => {
    for (const a of adjacentChapters()) {
      if (token !== renderToken || t !== currentTranslation) return;   // reader moved on
      try { await fetchBollsChapter(a.book, a.chapter, t, { prefetch: true }); }
      catch (e) { return; }   // offline or rate limited: stop quietly, the reader will fetch on demand
    }
  };
  if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 3000 });
  else setTimeout(run, 800);
}

async function fetchChapter(book, chapter, translation) {
  if (LOCAL_TRANSLATIONS.has(translation)) {
    return fetchLocalChapter(book, chapter, translation);
  }
  // Fallback: NKJV (and any future API-only translation) via bolls.life
  return fetchBollsChapter(book, chapter, translation);
}

let currentTestament = 'ot';
let currentBook = BOOKS[0];
let currentChapter = 1;
let currentVerseCount = 0;
let highlightVerse = null;
let fontSize = 1.1; // rem
let currentTranslation = 'nkjv';

// ── Font Size (Feature 1) ──
function adjustFont(dir) {
  fontSize = Math.min(1.6, Math.max(0.8, parseFloat((fontSize + dir * 0.1).toFixed(1))));
  document.documentElement.style.setProperty('--verse-font-size', fontSize + 'rem');
  document.querySelectorAll('.verse-text').forEach(el => el.style.fontSize = fontSize + 'rem');
}

function updateTranslationInfo(t) {
  const info = TRANSLATION_INFO[t];
  if (!info) return;
  document.getElementById('translation-label-text').textContent = TRANSLATIONS[t];
  const abbrEl = document.getElementById('translation-label-abbr');
  if (abbrEl) abbrEl.textContent = TRANSLATION_ABBR[t] || t.toUpperCase();
  // Keep custom dropdown button label in sync
  const btnText = document.getElementById('btn-translation-text');
  if (btnText) btnText.textContent = TRANSLATION_ABBR[t] || t.toUpperCase();
  // Mark selected item in custom dropdown
  document.querySelectorAll('#translation-dropdown-menu .parallel-dropdown-item').forEach(el => {
    el.classList.toggle('selected', el.getAttribute('onclick')?.includes(`'${t}'`));
  });
  document.getElementById('trans-info-title').textContent = info.full;
  document.getElementById('trans-info-year').textContent  = info.year;
  document.getElementById('trans-info-body').textContent  = info.body;
}

function toggleTransInfo() {
  document.getElementById('trans-info-btn').classList.toggle('open');
}

// Close info popup when clicking elsewhere
document.addEventListener('click', e => {
  const btn = document.getElementById('trans-info-btn');
  if (btn && !btn.contains(e.target)) btn.classList.remove('open');
});

// ── Translation Change ──
function onTranslationChange() {
  currentTranslation = document.getElementById('sel-translation').value;
  updateTranslationInfo(currentTranslation);
  updateManuscriptBar(currentTranslation, currentBook.testament);
  syncFloatingBar();
  highlightVerse = null;
  savePosition();
  renderPassage();
}

// ── Reading Mode (Feature 2) ──
let inReadingMode = false;
function toggleReadingMode() {
  inReadingMode = !inReadingMode;
  document.body.classList.toggle('reading-mode', inReadingMode);
  document.getElementById('btn-reading-mode').classList.toggle('active', inReadingMode);
  if (!inReadingMode) window.scrollTo({ top: 0, behavior: 'smooth' });
  if (inReadingMode) { closeStrongsPanel(); }
}

// ── Keyboard Shortcuts (Feature 3) ──
document.addEventListener('keydown', e => {
  // Presentation mode has its own arrow-key handler; running both advanced two chapters per press.
  if (document.body.classList.contains('pres-mode')) return;
  const tag = document.activeElement.tagName;
  if (tag === 'SELECT' || tag === 'INPUT') return;
  if (e.key === 'ArrowLeft') goChapter(-1);
  if (e.key === 'ArrowRight') goChapter(1);
  if (e.key === 'Escape') {
    if (inReadingMode) toggleReadingMode();
    closeStrongsPanel();
  }
});

// ── Swipe to change chapter (mobile) ──
(function () {
  let startX = 0, startY = 0;
  const area = document.getElementById('verses-area');
  area.addEventListener('touchstart', e => {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  }, { passive: true });
  area.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    goChapter(dx < 0 ? 1 : -1);
  }, { passive: true });
})();

// ── Supabase: Highlights & Auth ──
const SUPA_URL  = 'https://buiimjkexunoowtxwrld.supabase.co';
const SUPA_KEY  = 'sb_publishable_yGZVEWf-DlOwXBVADq6smQ_LPNSfrzL';
const supa      = supabase.createClient(SUPA_URL, SUPA_KEY, { auth: { flowType: 'pkce' } });

// In-memory highlight cache: key = "Book:ch:v" → color string
const HIGHLIGHT_CACHE = {};

// ── Auth ──
let currentAuthUser = null;
let hasRealUser = false;        // true once a non-anonymous user signs in; blocks the anonymous fallback
let anonFallbackTimer = null;
let anonSignInPromise = null;   // in-flight anonymous sign-in, shared so overlapping triggers create one user

// The only place that creates anonymous users. signOut() and the no-session fallback can both ask
// for one within the same second; without the shared promise and the session re-check that made two.
function ensureAnonSession() {
  if (anonSignInPromise) return anonSignInPromise;
  anonSignInPromise = (async () => {
    try {
      const { data } = await supa.auth.getSession();
      if (data?.session || hasRealUser) return;
      const { error } = await supa.auth.signInAnonymously();
      if (error) throw error;
      // onAuthStateChange (SIGNED_IN) sets currentAuthUser and loads highlights
    } catch (err) {
      console.error('[auth] anonymous sign-in failed', err);
    }
  })().finally(() => { anonSignInPromise = null; });
  return anonSignInPromise;
}

async function initAuth() {
  // Handle password-reset redirect
  const hash = new URLSearchParams(window.location.hash.replace('#', ''));
  if (hash.get('type') === 'recovery') {
    openAuthModal('reset');
  }

  supa.auth.onAuthStateChange(async (event, session) => {
    clearTimeout(anonFallbackTimer);
    if (session) {
      currentAuthUser = session.user;
      const u = session.user;
      const isAnon = !u || (u.is_anonymous === true && !u.email && !(u.identities?.length));
      if (!isAnon) hasRealUser = true;
      updateAuthUI();
      if (isAnon) loadHighlights();
      // Outside this callback: awaiting Supabase calls inside onAuthStateChange can deadlock
      else setTimeout(async () => {
        // The notes code is in a later <script>; on a fast load sign-in can finish first. It then
        // catches up by itself when it runs (see notesInit's caller), so only call it if it exists.
        if (typeof notesOnSignedIn === 'function') notesOnSignedIn(u);
        const kept = await carryOverHighlights(u);
        await loadHighlights();
        if (kept) setTimeout(() => showAuthToast(`Kept ${kept} highlight${kept === 1 ? '' : 's'} from before you signed in ✓`), 1500);
      }, 0);
      if (!isAnon && event === 'SIGNED_IN') {
        closeAuthModal();
        const email = u.email || u.identities?.[0]?.identity_data?.email || '';
        showAuthToast('Signed in' + (email ? ' as ' + email : '') + ' ✓');
      }
    } else if (!hasRealUser) {
      // No session and no real user yet — fall back to anonymous browsing.
      // Guard prevents a SIGNED_OUT event from the old anonymous session
      // (fired during OAuth exchange) from overwriting a real signed-in user.
      anonFallbackTimer = setTimeout(() => { if (!hasRealUser) ensureAnonSession(); }, 1000);
    }
  });

  // Trigger the initial session check
  await supa.auth.getSession();
}

function showAuthToast(msg) {
  const t = document.getElementById('auth-toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 3500);
}

function isAnonUser(u) {
  return !u || (u.is_anonymous === true && !u.email && !(u.identities?.length));
}

// ── Keep highlights made before signing in ──
// Signing in switches to a different user, so highlights made anonymously would be left behind.
// Just before sign-in they are copied to this device (Google sign-in leaves the page), and once the
// real user is signed in they are added to that account. Rows the account already has win.
const HL_CARRY_KEY = 'coc_hl_carry';
const HL_CARRY_MAX_AGE = 24 * 3600 * 1000;

function stashAnonHighlights() {
  if (!currentAuthUser || !isAnonUser(currentAuthUser)) return;
  const rows = Object.entries(HIGHLIGHT_CACHE).map(([key, e]) => {
    const [book, chapter, verse] = key.split(':');
    const ul = e.style === 'underline';
    return { book, chapter: +chapter, verse: +verse, color: e.color, style: e.style || 'highlight',
             ul_style: ul ? e.ulStyle : null, ul_weight: ul ? e.ulWeight : null,
             tags: e.tags && e.tags.length ? e.tags : null };
  });
  if (rows.length) lsSet(HL_CARRY_KEY, JSON.stringify({ from: currentAuthUser.id, at: Date.now(), rows }));
  else lsRemove(HL_CARRY_KEY);
}

// Returns how many highlights were added to the account
async function carryOverHighlights(user) {
  let carry = null;
  try { carry = JSON.parse(lsGet(HL_CARRY_KEY) || 'null'); } catch (e) {}
  if (!carry || !Array.isArray(carry.rows)) return 0;
  if (carry.from === user.id || !(Date.now() - carry.at < HL_CARRY_MAX_AGE)) { lsRemove(HL_CARRY_KEY); return 0; }
  const rows = carry.rows.map(r => ({ ...r, user_id: user.id }));
  const { data, error } = await hlRequest(() => supa.from('highlights')
    .upsert(rows, { onConflict: 'user_id,book,chapter,verse', ignoreDuplicates: true }).select('verse'));
  if (error) { reportHighlightError('save', error); return 0; }   // keep the copy: retried at the next sign-in
  lsRemove(HL_CARRY_KEY);
  return (data || []).length;
}

// The first highlight made without an account: say where it is kept and offer to sign in (once)
const SIGNIN_NUDGE_KEY = 'coc_signin_nudged';
function maybeShowSigninNudge() {
  if (!currentAuthUser || !isAnonUser(currentAuthUser) || lsGet(SIGNIN_NUDGE_KEY)) return;
  lsSet(SIGNIN_NUDGE_KEY, '1');
  const n = document.getElementById('signin-nudge');
  if (!n) return;
  n.hidden = false;
  clearTimeout(n._timer);
  n._timer = setTimeout(hideSigninNudge, 12000);
}
function hideSigninNudge() {
  const n = document.getElementById('signin-nudge');
  if (n) n.hidden = true;
}

function updateAuthUI() {
  const statusRow  = document.getElementById('auth-status-row');
  const btnsWrap   = document.getElementById('auth-settings-btns');
  if (!statusRow) return;
  const u = currentAuthUser;
  const isAnon = !u || (u.is_anonymous === true && !u.email && !(u.identities?.length));
  if (isAnon) {
    statusRow.textContent = 'Browsing anonymously';
    btnsWrap.innerHTML = `<button class="pill-settings-item" style="width:100%" onclick="openAuthModal('signin')">Sign in / Sign up</button>`;
  } else {
    const label = u.email || u.identities?.[0]?.identity_data?.email || 'Signed in';
    statusRow.textContent = label;
    btnsWrap.innerHTML = `<button class="pill-settings-item" style="width:100%" onclick="signOut()">Sign out</button>`;
  }
}

async function signOut() {
  const leavingUser = currentAuthUser && !isAnonUser(currentAuthUser) ? currentAuthUser.id : null;
  if (leavingUser) await notesBeforeSignOut();
  hasRealUser = false;
  const { error } = await supa.auth.signOut();
  // supabase-js clears the local session even when the server call fails, so carry on either way
  if (error) console.error('[auth] sign-out failed on the server', error);
  currentAuthUser = null;
  if (leavingUser) notesAfterSignOut(leavingUser);
  Object.keys(HIGHLIGHT_CACHE).forEach(k => delete HIGHLIGHT_CACHE[k]);
  applyHighlightsToPage();
  updateAuthUI();
  clearTimeout(anonFallbackTimer);
  await ensureAnonSession();
}

// ── Auth Modal ──
function openAuthModal(view) {
  document.getElementById('auth-modal-overlay').classList.add('open');
  renderAuthView(view);
}

function closeAuthModal() {
  document.getElementById('auth-modal-overlay').classList.remove('open');
}

document.getElementById('auth-modal-overlay').addEventListener('click', e => {
  if (e.target === document.getElementById('auth-modal-overlay')) closeAuthModal();
});

function renderAuthView(view) {
  const title = document.getElementById('auth-modal-title');
  const body  = document.getElementById('auth-modal-body');

  if (view === 'signin') {
    title.textContent = 'Sign in';
    body.innerHTML = `
      <button class="auth-btn auth-btn-google" onclick="signInWithGoogle()">
        <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.16C6.51 42.68 14.62 48 24 48z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.16C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.75l7.97-6.16z"/><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.33 2.56 13.25l7.97 6.16C12.43 13.72 17.74 9.5 24 9.5z"/></svg>
        Continue with Google
      </button>
      <div style="text-align:center;color:var(--muted,#888);font-size:.78rem;margin:2px 0">or</div>
      <input class="auth-input" id="auth-email" type="email" placeholder="Email address" autocomplete="email"/>
      <input class="auth-input" id="auth-password" type="password" placeholder="Password" autocomplete="current-password"/>
      <div id="auth-msg" class="auth-msg"></div>
      <button class="auth-btn auth-btn-primary" onclick="doSignIn()">Sign in</button>
      <button class="auth-btn-link" onclick="renderAuthView('signup')">No account? Sign up</button>
      <button class="auth-btn-link" onclick="renderAuthView('forgot')">Forgot password?</button>`;
  } else if (view === 'signup') {
    title.textContent = 'Create account';
    body.innerHTML = `
      <button class="auth-btn auth-btn-google" onclick="signInWithGoogle()">
        <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.16C6.51 42.68 14.62 48 24 48z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.16C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.75l7.97-6.16z"/><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.33 2.56 13.25l7.97 6.16C12.43 13.72 17.74 9.5 24 9.5z"/></svg>
        Continue with Google
      </button>
      <div style="text-align:center;color:var(--muted,#888);font-size:.78rem;margin:2px 0">or</div>
      <input class="auth-input" id="auth-email" type="email" placeholder="Email address" autocomplete="email"/>
      <input class="auth-input" id="auth-password" type="password" placeholder="Password (min 6 chars)" autocomplete="new-password"/>
      <div id="auth-msg" class="auth-msg"></div>
      <button class="auth-btn auth-btn-primary" onclick="doSignUp()">Create account</button>
      <button class="auth-btn-link" onclick="renderAuthView('signin')">Already have an account? Sign in</button>`;
  } else if (view === 'forgot') {
    title.textContent = 'Reset password';
    body.innerHTML = `
      <p class="auth-msg">Enter your email and we'll send a reset link.</p>
      <input class="auth-input" id="auth-email" type="email" placeholder="Email address" autocomplete="email"/>
      <div id="auth-msg" class="auth-msg"></div>
      <button class="auth-btn auth-btn-primary" onclick="doForgotPassword()">Send reset link</button>
      <button class="auth-btn-link" onclick="renderAuthView('signin')">Back to sign in</button>`;
  } else if (view === 'reset') {
    title.textContent = 'Set new password';
    body.innerHTML = `
      <input class="auth-input" id="auth-password" type="password" placeholder="New password (min 6 chars)" autocomplete="new-password"/>
      <div id="auth-msg" class="auth-msg"></div>
      <button class="auth-btn auth-btn-primary" onclick="doResetPassword()">Update password</button>`;
  }
}

function setAuthMsg(msg, isError = false) {
  const el = document.getElementById('auth-msg');
  if (el) { el.textContent = msg; el.className = 'auth-msg' + (isError ? ' error' : ''); }
}

async function signInWithGoogle() {
  stashAnonHighlights();
  await supa.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + '/bible-reader.html' }
  });
}

async function doSignIn() {
  const email = document.getElementById('auth-email')?.value.trim();
  const pass  = document.getElementById('auth-password')?.value;
  if (!email || !pass) return setAuthMsg('Please enter email and password.', true);
  setAuthMsg('Signing in…');
  stashAnonHighlights();
  const { error } = await supa.auth.signInWithPassword({ email, password: pass });
  if (error) return setAuthMsg(error.message, true);
  closeAuthModal();
}

async function doSignUp() {
  const email = document.getElementById('auth-email')?.value.trim();
  const pass  = document.getElementById('auth-password')?.value;
  if (!email || !pass) return setAuthMsg('Please enter email and password.', true);
  if (pass.length < 6) return setAuthMsg('Password must be at least 6 characters.', true);
  setAuthMsg('Creating account…');
  const { error } = await supa.auth.signUp({ email, password: pass });
  if (error) return setAuthMsg(error.message, true);
  setAuthMsg('Check your email to confirm your account.');
}

async function doForgotPassword() {
  const email = document.getElementById('auth-email')?.value.trim();
  if (!email) return setAuthMsg('Please enter your email.', true);
  setAuthMsg('Sending…');
  const { error } = await supa.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.href + '#type=recovery'
  });
  if (error) return setAuthMsg(error.message, true);
  setAuthMsg('Reset link sent — check your email.');
}

async function doResetPassword() {
  const pass = document.getElementById('auth-password')?.value;
  if (!pass || pass.length < 6) return setAuthMsg('Password must be at least 6 characters.', true);
  setAuthMsg('Updating…');
  const { error } = await supa.auth.updateUser({ password: pass });
  if (error) return setAuthMsg(error.message, true);
  setAuthMsg('Password updated! You are now signed in.');
  setTimeout(closeAuthModal, 1800);
}

// ── Highlights data layer ──
// Failures used to be dropped, so a broken save or load looked like success. Report them once per burst
// (a multi-verse highlight fires one write per verse) and keep the detail in the console.
let hlErrorShownAt = 0;
function reportHighlightError(action, error) {
  console.error(`[highlights] ${action} failed`, error);
  if (Date.now() - hlErrorShownAt < 4000) return;
  hlErrorShownAt = Date.now();
  const offline = navigator.onLine === false;
  showAuthToast(action === 'load'
    ? (offline ? 'Offline: your highlights could not be loaded' : 'Could not load your highlights. Please reload the page.')
    : (offline ? 'Offline: highlight not saved' : 'Highlight not saved. Please try again.'));
}

// supabase-js resolves with { error } for HTTP failures but can still throw (e.g. aborted fetch)
async function hlRequest(build) {
  try { return await build(); } catch (error) { return { data: null, error }; }
}

// Writes to the same verse run in order, so a tag update cannot land before the insert it belongs to
const hlWriteChain = {};
function hlQueueWrite(key, fn) {
  const next = (hlWriteChain[key] || Promise.resolve()).then(fn, fn);
  hlWriteChain[key] = next;
  next.finally(() => { if (hlWriteChain[key] === next) delete hlWriteChain[key]; });
  return next;
}

let hlLoadSeq = 0;
async function loadHighlights() {
  const user = currentAuthUser;
  if (!user) return;
  const seq = ++hlLoadSeq;
  const { data, error } = await hlRequest(() =>
    supa.from('highlights').select('book,chapter,verse,color,style,ul_style,ul_weight,tags'));
  if (seq !== hlLoadSeq || currentAuthUser?.id !== user.id) return; // superseded by a newer load or user
  if (error || !data) return reportHighlightError('load', error);
  Object.keys(HIGHLIGHT_CACHE).forEach(k => delete HIGHLIGHT_CACHE[k]);
  data.forEach(r => {
    HIGHLIGHT_CACHE[`${r.book}:${r.chapter}:${r.verse}`] = {
      color: r.color, style: r.style || 'highlight',
      ulStyle: r.ul_style || 'solid', ulWeight: r.ul_weight || 'medium',
      tags: Array.isArray(r.tags) ? r.tags : []
    };
  });
  applyHighlightsToPage();
}

async function setHighlight(book, chapter, verse, color, style, ulStyle, ulWeight) {
  const key = `${book}:${chapter}:${verse}`;
  const previous = HIGHLIGHT_CACHE[key];
  const existingTags = previous?.tags || [];
  if (color) {
    HIGHLIGHT_CACHE[key] = {
      color, style: style || 'highlight',
      ulStyle: ulStyle || 'solid', ulWeight: ulWeight || 'medium',
      tags: existingTags
    };
  } else {
    delete HIGHLIGHT_CACHE[key];
  }
  applyHighlightsToPage();
  const mine = HIGHLIGHT_CACHE[key]; // undefined for a removal
  const user = currentAuthUser;
  if (!user) return reportHighlightError('save', new Error('no session'));
  const { error } = await hlQueueWrite(key, () => hlRequest(() => color
    ? supa.from('highlights').upsert(
        { user_id: user.id, book, chapter, verse, color,
          style: style || 'highlight', ul_style: ulStyle || null, ul_weight: ulWeight || null,
          tags: existingTags.length ? existingTags : null },
        { onConflict: 'user_id,book,chapter,verse' })
    : supa.from('highlights').delete().match({ user_id: user.id, book, chapter, verse })));
  if (!error) { if (color) maybeShowSigninNudge(); return; }
  // Undo the optimistic change so the page matches what is stored, unless the verse changed again since
  if (HIGHLIGHT_CACHE[key] === mine && currentAuthUser?.id === user.id) {
    if (previous) HIGHLIGHT_CACHE[key] = previous; else delete HIGHLIGHT_CACHE[key];
    applyHighlightsToPage();
  }
  reportHighlightError('save', error);
}

async function setHighlightTags(book, chapter, verse, tags) {
  const key = `${book}:${chapter}:${verse}`;
  const entry = HIGHLIGHT_CACHE[key];
  if (!entry) return;
  entry.tags = tags;
  const user = currentAuthUser;
  if (!user) return reportHighlightError('save', new Error('no session'));
  // .select() returns the updated rows: zero rows means nothing was stored, which is a failure too
  const { data, error } = await hlQueueWrite(key, () => hlRequest(() =>
    supa.from('highlights').update({ tags: tags.length ? tags : null })
      .match({ user_id: user.id, book, chapter, verse }).select('verse')));
  if (error || !data?.length) reportHighlightError('save', error || new Error('tag update matched no row'));
}

// Verses the picker acts on: the one verse, or every verse selected when it was opened
function hlPickerTargets() {
  if (hlPickerBulk) return hlPickerBulkVerses.slice();
  return hlPickerVerse !== null ? [hlPickerVerse] : [];
}

function hlRenderPickerTags() {
  const section   = document.getElementById('hl-tags-section');
  const container = document.getElementById('hl-picker-tags');
  if (!section || !container) return;
  const targets = hlPickerTargets();
  section.style.display = targets.length ? '' : 'none';
  const label = section.querySelector('.hl-tags-label');
  if (label) label.textContent = targets.length > 1 ? `Tags · all ${targets.length} verses` : 'Tags';
  // With several verses, show the tags they all share; removing one removes it from all of them
  const tagLists = targets.map(v => HIGHLIGHT_CACHE[`${currentBook.name}:${currentChapter}:${v}`]?.tags || []);
  const tags = tagLists.length ? tagLists.reduce((common, list) => common.filter(t => list.includes(t))) : [];
  container.innerHTML = tags.map(t => {
    const safe = t.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    return `<span class="hl-picker-tag">${safe}<button class="hl-picker-tag-rm" data-tag="${safe}" onclick="hlRemovePickerTag(this.dataset.tag)">×</button></span>`;
  }).join('');
}

function hlAfterTagChange() {
  hlRenderPickerTags();
  applyHighlightsToPage(); // refresh the tag chips shown in the text
  const panel = document.getElementById('hl-panel');
  if (panel && panel.classList.contains('visible')) renderHighlightsPanel();
}

function hlRemovePickerTag(tag) {
  hlPickerTargets().forEach(v => {
    const entry = HIGHLIGHT_CACHE[`${currentBook.name}:${currentChapter}:${v}`];
    if (!entry || !(entry.tags || []).includes(tag)) return;
    entry.tags = entry.tags.filter(t => t !== tag);
    setHighlightTags(currentBook.name, currentChapter, v, entry.tags);
  });
  hlAfterTagChange();
}

function hlAddTagFromInput() {
  const input = document.getElementById('hl-tag-input');
  const targets = hlPickerTargets();
  if (!input || !targets.length) { if (input) input.value = ''; return; }
  const raw = input.value.trim();
  if (!raw) return;
  const newTags = raw.split(/[,，]+/).map(t => t.trim().toLowerCase()).filter(Boolean);
  targets.forEach(v => {
    const key = `${currentBook.name}:${currentChapter}:${v}`;
    let entry = HIGHLIGHT_CACHE[key];
    if (!entry) {
      // Auto-create a yellow highlight so the tag has somewhere to live
      setHighlight(currentBook.name, currentChapter, v, 'yellow', 'highlight', null, null);
      entry = HIGHLIGHT_CACHE[key];
    }
    if (!entry) return;
    entry.tags = [...new Set([...(entry.tags || []), ...newTags])].slice(0, 10);
    setHighlightTags(currentBook.name, currentChapter, v, entry.tags);
  });
  _hlSyncSwatchActive();
  input.value = '';
  hlAfterTagChange();
}

function hlTagInputKeydown(e) {
  if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); hlAddTagFromInput(); }
}

const HL_COLORS = ['yellow','green','blue','pink','orange'];

function hlClassForEntry(entry) {
  if (!entry || !entry.color) return null;
  if (entry.style === 'underline') {
    return `ul-${entry.color}-${entry.ulStyle || 'solid'}-${entry.ulWeight || 'medium'}`;
  }
  return `hl-${entry.color}`;
}

function applyHighlightsToPage() {
  const allHlClasses = [];
  HL_COLORS.forEach(c => {
    allHlClasses.push('hl-' + c);
    ['solid','dotted','wavy'].forEach(s =>
      ['thin','medium','thick'].forEach(w =>
        allHlClasses.push(`ul-${c}-${s}-${w}`)
      )
    );
  });
  document.querySelectorAll('.verse-block[data-verse]').forEach(el => {
    el.classList.remove(...allHlClasses);
    const key = `${el.dataset.book}:${el.dataset.chapter}:${el.dataset.verse}`;
    const entry = HIGHLIGHT_CACHE[key];
    const cls = hlClassForEntry(entry);
    if (cls) el.classList.add(cls);
    renderVerseTagChips(el, entry?.tags || []);
  });
}

// Tag chips after the verse text (outside .verse-text, so copy/share never includes them).
// Tapping one opens My Highlights filtered to that tag.
function renderVerseTagChips(el, tags) {
  let wrap = el.querySelector(':scope > .verse-tags');
  if (!tags.length) { if (wrap) wrap.remove(); return; }
  if (!wrap) {
    wrap = document.createElement('span');
    wrap.className = 'verse-tags';
    el.appendChild(wrap);
  }
  const sig = tags.join('\u0001');
  if (wrap.dataset.sig === sig) return;
  wrap.dataset.sig = sig;
  wrap.innerHTML = '';
  tags.forEach(t => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'verse-tag';
    b.textContent = t;
    b.title = 'Show all verses tagged “' + t + '”';
    b.addEventListener('click', ev => { ev.stopPropagation(); openHighlightsPanel({ tag: t }); });
    b.addEventListener('touchstart', ev => ev.stopPropagation(), { passive: true }); // no long-press picker
    wrap.appendChild(b);
  });
}

// ── Highlight / Underline picker ──
let hlPickerVerse = null;       // single verse (right-click/long-press)
let hlPickerBulk  = false;      // true when opened from the selection bar with 2+ verses
let hlPickerBulkVerses = [];    // the selected verses, captured when the bulk picker opens
let hlPickerFromSelection = false; // opened from the selection bar: clear the selection on close
let hlPickerJustOpened = false; // blocks post-long-press synthetic click from closing picker
let hlPickerMode  = 'highlight';
let hlPickerUlStyle  = 'solid';
let hlPickerUlWeight = 'medium';

const hlPicker = document.getElementById('hl-picker');

function hlSetMode(mode) {
  hlPickerMode = mode;
  document.getElementById('hl-mode-hl').classList.toggle('active', mode === 'highlight');
  document.getElementById('hl-mode-ul').classList.toggle('active', mode === 'underline');
  document.getElementById('hl-ul-options').style.display = mode === 'underline' ? 'flex' : 'none';
  // mark active swatch if current verse already has a mark
  _hlSyncSwatchActive();
}

function hlSetUlStyle(s) {
  hlPickerUlStyle = s;
  hlPicker.querySelectorAll('[data-ul-style]').forEach(b => b.classList.toggle('active', b.dataset.ulStyle === s));
}

function hlSetUlWeight(w) {
  hlPickerUlWeight = w;
  hlPicker.querySelectorAll('[data-ul-weight]').forEach(b => b.classList.toggle('active', b.dataset.ulWeight === w));
}

function _hlSyncSwatchActive() {
  const entry = hlPickerVerse !== null ? HIGHLIGHT_CACHE[`${currentBook.name}:${currentChapter}:${hlPickerVerse}`] : null;
  hlPicker.querySelectorAll('.hl-swatch').forEach(sw => {
    sw.classList.toggle('active', !!(entry && entry.color === sw.dataset.color && entry.style === hlPickerMode));
  });
}

hlPicker.querySelectorAll('.hl-swatch').forEach(sw => {
  sw.addEventListener('click', e => {
    e.stopPropagation();
    const color    = sw.dataset.color; // '' = remove
    const style    = color ? hlPickerMode      : null;
    const ulStyle  = color && style === 'underline' ? hlPickerUlStyle  : null;
    const ulWeight = color && style === 'underline' ? hlPickerUlWeight : null;
    if (hlPickerBulk) {
      // Bulk: apply to every selected verse; stay open so tags can be added next (remove closes)
      hlPickerBulkVerses.forEach(v => setHighlight(currentBook.name, currentChapter, v, color, style, ulStyle, ulWeight));
      if (!color) closeHlPicker();
      else hlRenderPickerTags();
    } else if (hlPickerVerse !== null) {
      setHighlight(currentBook.name, currentChapter, hlPickerVerse, color, style, ulStyle, ulWeight);
      if (!color) {
        // Remove swatch: close picker
        closeHlPicker();
      } else {
        // Colour picked: stay open so user can add tags; refresh active swatch + tag chips
        _hlSyncSwatchActive();
        hlRenderPickerTags();
      }
    }
  });
});

function closeHlPicker() {
  const wasOpen = hlPicker.classList.contains('open');
  hlPicker.classList.remove('open');
  document.getElementById('hl-backdrop').classList.remove('open');
  hlPickerVerse = null;
  hlPickerBulk  = false;
  hlPickerBulkVerses = [];
  if (wasOpen && hlPickerFromSelection) clearSelection();
  hlPickerFromSelection = false;
}

document.addEventListener('click', e => {
  if (hlPickerJustOpened) { hlPickerJustOpened = false; return; }
  // composedPath() is fixed at dispatch, so a button the picker re-rendered mid-click (tag ×) still counts as inside
  if (!e.composedPath().includes(hlPicker)) closeHlPicker();
});

function showHighlightPicker(e, verse) {
  e.preventDefault(); e.stopPropagation();
  hlPickerVerse = verse;
  hlPickerBulk  = false;
  hlPickerBulkVerses = [];
  hlPickerFromSelection = false;
  const entry = HIGHLIGHT_CACHE[`${currentBook.name}:${currentChapter}:${verse}`];
  hlSetMode(entry?.style === 'underline' ? 'underline' : 'highlight');
  if (entry?.style === 'underline') {
    hlSetUlStyle(entry.ulStyle || 'solid');
    hlSetUlWeight(entry.ulWeight || 'medium');
  }
  _hlSyncSwatchActive();
  hlRenderPickerTags();
  hlPicker.classList.add('open');
  hlPickerJustOpened = true;
  document.getElementById('hl-backdrop').classList.add('open');
  if (window.innerWidth > 640) {
    const x = Math.min(e.clientX, window.innerWidth  - 280);
    const y = Math.min(e.clientY + 8, window.innerHeight - 210);
    hlPicker.style.left = x + 'px';
    hlPicker.style.top  = y + 'px';
  }
}

function showHighlightPickerForSelection(e) {
  if (e) e.stopPropagation();
  const verses = Array.from(selectedVerses).sort((a, b) => a - b);
  if (!verses.length) return;
  hlPickerFromSelection = true;
  // One selected verse behaves exactly like right-click / long-press on it (current colour, tags)
  hlPickerVerse = verses.length === 1 ? verses[0] : null;
  hlPickerBulk  = verses.length > 1;
  hlPickerBulkVerses = hlPickerBulk ? verses : [];
  const entry = hlPickerVerse !== null ? HIGHLIGHT_CACHE[`${currentBook.name}:${currentChapter}:${hlPickerVerse}`] : null;
  hlSetMode(entry?.style === 'underline' ? 'underline' : 'highlight');
  if (entry?.style === 'underline') {
    hlSetUlStyle(entry.ulStyle || 'solid');
    hlSetUlWeight(entry.ulWeight || 'medium');
  }
  _hlSyncSwatchActive();
  hlRenderPickerTags();
  hlPicker.classList.add('open');
  document.getElementById('hl-backdrop').classList.add('open');
  if (window.innerWidth > 640) {
    const bar = document.getElementById('selection-bar').getBoundingClientRect();
    const x = Math.min(bar.left, window.innerWidth - 280);
    const y = bar.top - 20;
    hlPicker.style.left = x + 'px';
    hlPicker.style.top  = Math.max(10, y - 190) + 'px';
  }
}

// ── Init ──
initAuth();

// Safe localStorage wrappers: storage can throw (private mode, blocked site data, quota).
function lsGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
function lsSet(key, value) { try { localStorage.setItem(key, value); return true; } catch (e) { return false; } }
function lsRemove(key) { try { localStorage.removeItem(key); } catch (e) {} }

// ── localStorage (Feature 4) ──
function savePosition() {
  try {
    lsSet('biblePos', JSON.stringify({
      book: currentBook.name, chapter: currentChapter, testament: currentBook.testament,
      translation: currentTranslation
    }));
  } catch(e) {}
}
function restorePosition() {
  try {
    const saved = JSON.parse(lsGet('biblePos'));
    if (saved && saved.book) {
      const book = BOOKS.find(b => b.name === saved.book);
      if (book) {
        currentBook = book;
        currentChapter = saved.chapter || 1;
        currentTestament = book.testament;
        if (saved.translation && TRANSLATIONS[saved.translation]) {
          currentTranslation = saved.translation;
        }
      }
    }
  } catch(e) {}
}

// ── Verse Selection (Features 7 & 8) ──
const selectedVerses = new Set(); // stores verse numbers

function getVerseBlock(verseNum) {
  return document.getElementById('v' + verseNum)
    || document.querySelector(`.parallel-verse-block[data-verse="${verseNum}"]`);
}

function toggleVerseSelection(verseNum) {
  const el = getVerseBlock(verseNum);
  if (selectedVerses.has(verseNum)) {
    selectedVerses.delete(verseNum);
    if (el) el.classList.remove('selected');
  } else {
    selectedVerses.add(verseNum);
    if (el) el.classList.add('selected');
  }
  updateSelectionBar();
}

function updateSelectionBar() {
  const bar = document.getElementById('selection-bar');
  if (selectedVerses.size === 0) {
    bar.classList.remove('visible');
  } else {
    bar.classList.add('visible');
  }
}

function clearSelection() {
  selectedVerses.forEach(n => {
    const el = getVerseBlock(n);
    if (el) el.classList.remove('selected');
  });
  selectedVerses.clear();
  updateSelectionBar();
}

function selectionShare() {
  const sorted = Array.from(selectedVerses).sort((a,b) => a-b);
  if (sorted.length === 0) return;
  clearSelection();
  const abbr = TRANSLATION_ABBR[currentTranslation] || currentTranslation.toUpperCase();
  const lines = sorted.map(n => {
    const text = getVerseText(n) || '';
    return `"${text}" — ${currentBook.name} ${currentChapter}:${n} (${abbr})`;
  });
  const shareText = lines.join('\n');
  const firstVerse = sorted[0];
  const url = location.href.split('#')[0] + '#' + encodeURIComponent(currentBook.name) + '.' + currentChapter + '.' + firstVerse;
  const ref = sorted.length === 1
    ? `${currentBook.name} ${currentChapter}:${firstVerse} (${abbr})`
    : `${currentBook.name} ${currentChapter}:${sorted[0]}–${sorted[sorted.length-1]} (${abbr})`;

  if (navigator.share) {
    navigator.share({ title: ref, text: shareText, url }).catch(() => {});
    return;
  }

  const overlay = document.getElementById('share-modal-overlay');
  document.getElementById('share-modal-ref').textContent = ref;
  document.getElementById('share-modal-preview').textContent = sorted.map(n => getVerseText(n) || '').join(' ');
  const copyBtn = document.getElementById('share-btn-copy');
  copyBtn.textContent = '📋 Copy to clipboard';
  copyBtn.classList.remove('copied');
  overlay.dataset.shareText = shareText;
  overlay.dataset.shareUrl = url;
  overlay.classList.add('visible');
}

function getVerseText(verseNum) {
  // DOM-first (reading mode has id="v{n}")
  const el = document.getElementById('v' + verseNum);
  if (el) return stripStrongsNumbers(el.querySelector('.verse-text')?.textContent?.trim() || '');
  // BIBLE_CACHE fallback — works in parallel / interlinear / commentary
  const bookNum = BOOKS.findIndex(b => b.name === currentBook.name) + 1;
  const chapterData = BIBLE_CACHE[currentTranslation]?.[bookNum]?.[currentChapter];
  if (!chapterData) return '';
  const raw = chapterData[verseNum];
  if (!raw) return '';
  const text = (raw && typeof raw === 'object' && raw.t != null) ? raw.t : String(raw);
  return stripStrongsNumbers(text);
}

function copySelection() {
  const sorted = Array.from(selectedVerses).sort((a,b) => a-b);
  const lines = sorted.map(n => {
    const text = getVerseText(n);
    return `[${currentBook.name} ${currentChapter}:${n}] ${text}`;
  });
  const copyText = lines.join('\n') + '\n\n— ' + TRANSLATIONS[currentTranslation];

  // Update URL hash for first verse
  if (sorted.length > 0) {
    const hash = encodeURIComponent(currentBook.name) + '.' + currentChapter + '.' + sorted[0];
    history.replaceState(null, '', '#' + hash);
  }

  navigator.clipboard.writeText(copyText).catch(() => {
    const ta = document.createElement('textarea');
    ta.value = copyText;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  });

  // Flash feedback
  const btn = document.getElementById('sel-btn-copy');
  const orig = btn.textContent;
  btn.textContent = 'Copied!';
  setTimeout(() => btn.textContent = orig, 1500);
}

// ── Parse URL hash (Feature 8) ──
function parseHash() {
  const hash = decodeURIComponent(window.location.hash.slice(1));
  if (!hash) return;
  const parts = hash.split('.');
  if (parts.length < 2) return;
  const verse = parseInt(parts[parts.length - 1]);
  const chapter = parseInt(parts[parts.length - 2]);
  const bookName = parts.slice(0, parts.length - 2).join('.');
  const book = BOOKS.find(b => b.name === bookName);
  if (book && chapter >= 1 && chapter <= book.chapters) {
    currentBook = book;
    currentChapter = chapter;
    currentTestament = book.testament;
    if (!isNaN(verse) && verse >= 1) highlightVerse = verse;
  }
}

// ── Testament ──
function setTestament(t) {
  currentTestament = t;
  document.getElementById('btn-ot').classList.toggle('active', t === 'ot');
  document.getElementById('btn-nt').classList.toggle('active', t === 'nt');
  const books = BOOKS.filter(b => b.testament === t);
  currentBook = books[0];
  currentChapter = 1;
  highlightVerse = null;
  populateBookSelect();
  populateChapterSelect();
  populateVerseSelect(0);
  renderPassage();
}

function populateBookSelect() {
  const list = document.getElementById('book-dropdown-list');
  const label = document.getElementById('book-label');
  if (!list) return;
  const useMobileAbbr = window.innerWidth <= 540;
  list.innerHTML = '';
  BOOKS.filter(b => b.testament === currentTestament).forEach(book => {
    const btn = document.createElement('button');
    btn.className = 'book-dropdown-item' + (book.name === currentBook.name ? ' current' : '');
    btn.textContent = useMobileAbbr ? (BOOK_ABBR[book.name] || book.name) : book.name;
    btn.onclick = () => selectBookFromDropdown(book.name);
    list.appendChild(btn);
  });
  if (label) label.textContent = useMobileAbbr ? (BOOK_ABBR[currentBook.name] || currentBook.name) : currentBook.name;
}

function populateChapterSelect() {
  const sel = document.getElementById('sel-chapter');
  if (!sel) return;
  sel.innerHTML = '';
  for (let i = 1; i <= currentBook.chapters; i++) {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = 'Ch ' + i;
    if (i === currentChapter) opt.selected = true;
    sel.appendChild(opt);
  }
}

function populateVerseSelect(count) {
  const sel = document.getElementById('sel-verse');
  if (!sel) { currentVerseCount = count; if (pendingVerseGrid && count > 0) { pendingVerseGrid = false; openVerseGrid(); } return; }
  sel.innerHTML = '';
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'V…';
  placeholder.disabled = true;
  placeholder.selected = !highlightVerse;
  sel.appendChild(placeholder);
  for (let i = 1; i <= count; i++) {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = 'V ' + i;
    if (i === highlightVerse) opt.selected = true;
    sel.appendChild(opt);
  }
  currentVerseCount = count;
  if (pendingVerseGrid && count > 0) {
    pendingVerseGrid = false;
    openVerseGrid();
  }
}

function toggleBookDropdown(e) {
  e.stopPropagation();
  const menu = document.getElementById('book-dropdown-menu');
  if (!menu) return;
  const isOpen = menu.classList.contains('open');
  document.querySelectorAll('.pill-dropdown').forEach(m => m.classList.remove('open'));
  closeParallelDropdown(); closeCommentaryDropdown(); closeTranslationDropdown(); closeDictionaryDropdown();
  if (!isOpen) menu.classList.add('open');
}

function selectBookFromDropdown(name) {
  const book = BOOKS.find(b => b.name === name);
  if (!book) return;
  const sameBook = currentBook && currentBook.name === name;
  currentBook = book;
  if (!sameBook) currentChapter = 1;
  highlightVerse = null;
  document.getElementById('book-dropdown-menu').classList.remove('open');
  populateBookSelect();
  populateChapterSelect();
  populateVerseSelect(0);
  openChapterGrid();
}

// ── Grid Chapter / Verse Picker ──────────────────────────────────────────────

let pendingVerseGrid = false;

function openChapterGrid() {
  const title = document.getElementById('chapter-grid-title');
  const body  = document.getElementById('chapter-grid-body');
  title.textContent = currentBook.name;
  body.innerHTML = '';
  for (let i = 1; i <= currentBook.chapters; i++) {
    const btn = document.createElement('button');
    btn.className = 'grid-btn' + (i === currentChapter ? ' current' : '');
    btn.textContent = i;
    btn.onclick = () => selectChapterFromGrid(i);
    body.appendChild(btn);
  }
  document.getElementById('chapter-grid-backdrop').classList.add('open');
  document.getElementById('chapter-grid-modal').classList.add('open');
}

function closeChapterGrid() {
  document.getElementById('chapter-grid-backdrop').classList.remove('open');
  document.getElementById('chapter-grid-modal').classList.remove('open');
}

function selectChapterFromGrid(num) {
  currentChapter = num;
  highlightVerse = null;
  populateChapterSelect();
  populateVerseSelect(0);
  closeChapterGrid();
  pendingVerseGrid = true;
  renderPassage();
}

function openVerseGrid() {
  const title = document.getElementById('verse-grid-title');
  const body  = document.getElementById('verse-grid-body');
  title.textContent = currentBook.name + ' ' + currentChapter;
  body.innerHTML = '';
  for (let i = 1; i <= currentVerseCount; i++) {
    const btn = document.createElement('button');
    btn.className = 'grid-btn';
    btn.textContent = i;
    btn.onclick = () => selectVerseFromGrid(i);
    body.appendChild(btn);
  }
  document.getElementById('verse-grid-backdrop').classList.add('open');
  document.getElementById('verse-grid-modal').classList.add('open');
}

function closeVerseGrid() {
  document.getElementById('verse-grid-backdrop').classList.remove('open');
  document.getElementById('verse-grid-modal').classList.remove('open');
  pendingVerseGrid = false;
}

function selectVerseFromGrid(num) {
  closeVerseGrid();
  highlightVerse = num;
  populateVerseSelect(currentVerseCount);
  setTimeout(() => scrollToVerse(num), 80);
}

function onChapterChange() {}

function onVerseChange() {}

function goChapter(dir) {
  if (dir === -1) {
    if (currentChapter > 1) { currentChapter--; }
    else {
      const idx = BOOKS.indexOf(currentBook);
      if (idx > 0) {
        currentBook = BOOKS[idx - 1];
        currentChapter = currentBook.chapters;
        if (currentBook.testament !== currentTestament) setTestamentSilent(currentBook.testament);
      } else return;
    }
  } else {
    if (currentChapter < currentBook.chapters) { currentChapter++; }
    else {
      const idx = BOOKS.indexOf(currentBook);
      if (idx < BOOKS.length - 1) {
        currentBook = BOOKS[idx + 1];
        currentChapter = 1;
        if (currentBook.testament !== currentTestament) setTestamentSilent(currentBook.testament);
      } else return;
    }
  }
  highlightVerse = null;
  syncDropdowns();
  renderPassage();
}

function setTestamentSilent(t) {
  currentTestament = t;
  document.getElementById('btn-ot').classList.toggle('active', t === 'ot');
  document.getElementById('btn-nt').classList.toggle('active', t === 'nt');
  populateBookSelect();
}

function syncDropdowns() {
  if (currentBook.testament !== currentTestament) setTestamentSilent(currentBook.testament);
  populateBookSelect();
  populateChapterSelect();
  populateVerseSelect(0);
}

function scrollToVerse(n) {
  document.querySelectorAll('.verse-block').forEach(el => el.classList.remove('highlighted'));
  const target = document.getElementById('v' + n);
  if (target) {
    target.classList.add('highlighted');
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

let renderToken = 0;

async function renderPassage() {
  const token = ++renderToken;
  const area = document.getElementById('verses-area');
  area.innerHTML = '<div class="state-msg"><div class="spinner"></div><p>Loading scripture…</p></div>';

  const ref = currentBook.name + ' ' + currentChapter;
  const bookDisplay = window.innerWidth <= 540 ? (BOOK_ABBR[currentBook.name] || currentBook.name) : currentBook.name;
  document.getElementById('passage-ref-top').textContent = bookDisplay + ' ' + currentChapter;
  updateBookInfo(currentBook.name);
  updateManuscriptBar(currentTranslation, currentBook.testament);
  syncFloatingBar();

  const isFirst = currentBook === BOOKS[0] && currentChapter === 1;
  const isLast = currentBook === BOOKS[BOOKS.length-1] && currentChapter === currentBook.chapters;
  ['btn-prev-top','btn-prev-bot'].forEach(id => document.getElementById(id).disabled = isFirst);
  ['btn-next-top','btn-next-bot'].forEach(id => document.getElementById(id).disabled = isLast);

  savePosition();
  historyPush();
  syncHistoryBtns();
  if (typeof atlasSync === 'function') atlasSync();

  // Parallel mode — hand off to parallel renderer
  if (parallelMode) {
    if (token !== renderToken) return;
    return renderParallelPassage(area, token);
  }

  // Commentary mode
  if (commentaryMode) {
    if (token !== renderToken) return;
    return renderCommentaryPassage(area, token);
  }

  // Interlinear mode
  if (interlinearMode) {
    if (token !== renderToken) return;
    return renderInterlinearPassage(area, token);
  }

  try {
    const verses = await fetchChapter(currentBook, currentChapter, currentTranslation);
    if (token !== renderToken) return; // navigation changed — discard this render
    const count = verses.length;
    populateVerseSelect(count);

    // Build verses using DOM
    area.innerHTML = '';
    clearSelection();
  closeStrongsPanel();
  if (parseStrongsHtml._logged) parseStrongsHtml._logged = false;
    verses.forEach(v => {
      const div = document.createElement('div');
      div.className = 'verse-block' + (highlightVerse === v.verse ? ' highlighted' : '');
      div.id = 'v' + v.verse;
      div.dataset.book    = currentBook.name;
      div.dataset.chapter = currentChapter;
      div.dataset.verse   = v.verse;
      // Long-press to highlight on mobile
      let lpTimer = null;
      div.addEventListener('touchstart', e => {
        lpTimer = setTimeout(() => { showHighlightPicker(e, v.verse); }, 500);
      }, { passive: true });
      div.addEventListener('touchend',   () => clearTimeout(lpTimer), { passive: true });
      div.addEventListener('touchmove',  () => clearTimeout(lpTimer), { passive: true });

      const num = document.createElement('sup');
      num.className = 'verse-num';
      num.textContent = v.verse;
      num.title = 'Click to select · Right-click to highlight';
      num.tabIndex = 0;
      num.setAttribute('role', 'button');
      num.setAttribute('aria-label', 'Select verse ' + v.verse);
      num.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); toggleVerseSelection(v.verse); }
      });
      num.addEventListener('click', e => {
        e.stopPropagation();
        toggleVerseSelection(v.verse);
      });
      num.addEventListener('contextmenu', e => {
        e.preventDefault(); e.stopPropagation(); showHighlightPicker(e, v.verse);
      });

      let txt;
      if (STRONGS_TRANSLATIONS.has(currentTranslation) && v.rawHtml) {
        // Build clickable Strong's words
        txt = document.createElement('span');
        txt.className = 'verse-text';
        txt.style.fontSize = fontSize + 'rem';
        const tokens = parseStrongsHtml(v.rawHtml);
        tokens.forEach(token => {
          if (token.type === 'word' && token.strongs) {
            const w = document.createElement('span');
            w.className = 'strongs-word';
            w.textContent = token.text;
            w.dataset.strongs = token.strongs;
            w.addEventListener('click', e => { e.stopPropagation(); showStrongsPanel(token.strongs, w); });
            txt.appendChild(w);
          } else {
            txt.appendChild(document.createTextNode(token.text));
          }
        });
      } else {
        txt = document.createElement('span');
        txt.className = 'verse-text';
        txt.style.fontSize = fontSize + 'rem';
        txt.textContent = v.text != null ? v.text : '';
      }

      div.appendChild(num);
      div.appendChild(txt);
      area.appendChild(div);
    });
    if (PLATE_TRANSLATIONS.has(currentTranslation)) {
      await insertPlates(area, currentBook.name, currentChapter, false);
      if (token !== renderToken) return;
    }
    applyHighlightsToPage();
    prefetchAdjacentChapters(token);

    if (highlightVerse) {
      setTimeout(() => scrollToVerse(highlightVerse), 80);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

  } catch (err) {
    if (token !== renderToken) return; // stale error from an earlier navigation
    const isLxxNt = currentTranslation === 'lxxe' && currentBook.testament === 'nt';
    const isOffline = !navigator.onLine;
    const msg = isLxxNt
      ? 'Old Testament Only — the Septuagint does not contain New Testament books.'
      : isOffline
        ? 'You appear to be offline. Please check your connection and try again.'
        : 'Could not load this passage. This may be a temporary network issue.';
    area.innerHTML = `<div class="state-msg">
      <p>${msg}</p>
      ${!isLxxNt ? `<button onclick="renderPassage()" style="margin-top:14px;padding:8px 20px;background:var(--green);color:#fff;border:none;border-radius:3px;font-family:'Nunito',sans-serif;font-size:0.82rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;cursor:pointer;">Try Again</button>` : ''}
    </div>`;
  }
}

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('nav-logo-img').src = LOGO_B64;
  updateBookInfo(currentBook.name);
  updateManuscriptBar(currentTranslation, currentBook.testament);
  initSearchDrag();
  initDictDrag();
});


// ── Parallel & Interlinear state ──────────────────────────────────────────────
let parallelMode        = false;
let interlinearMode     = false;
let parallelTranslation = 'kjvs';
function setDropdownBackdrop(visible) {
  const bd = document.getElementById('dropdown-backdrop');
  if (bd) bd.classList.toggle('visible', visible);
}

function closeTranslationDropdown() {
  const menu = document.getElementById('translation-dropdown-menu');
  const btn  = document.getElementById('btn-translation-label');
  if (menu) menu.classList.remove('open');
  if (btn)  btn.classList.remove('active');
  setDropdownBackdrop(false);
}

function toggleTranslationDropdown(e) {
  e.stopPropagation();
  const menu   = document.getElementById('translation-dropdown-menu');
  const btn    = document.getElementById('btn-translation-label');
  const isOpen = menu.classList.contains('open');
  if (!isOpen) {
    closeParallelDropdown(); closeCommentaryDropdown();
    document.querySelectorAll('.pill-dropdown').forEach(m => m.classList.remove('open'));
  }
  menu.classList.toggle('open', !isOpen);
  btn.classList.toggle('active', !isOpen);
  setDropdownBackdrop(!isOpen);
}

function selectTranslation(value, label) {
  closeTranslationDropdown();
  // Update hidden select and label button
  const sel = document.getElementById('sel-translation');
  if (sel) sel.value = value;
  const btn = document.getElementById('btn-translation-text');
  if (btn) btn.textContent = TRANSLATION_ABBR[value] || value.toUpperCase();
  // Mark selected item
  document.querySelectorAll('#translation-dropdown-menu .parallel-dropdown-item').forEach(el => {
    el.classList.toggle('selected', el.getAttribute('onclick').includes(`'${value}'`));
  });
  // Trigger translation change
  currentTranslation = value;
  updateTranslationInfo(value);
  updateManuscriptBar(value, currentBook.testament);
  syncFloatingBar();
  highlightVerse = null;
  savePosition();
  renderPassage();
  if (document.getElementById('search-panel').classList.contains('visible')) updateStrongsFilter();
}

function closeParallelDropdown() {
  document.getElementById('parallel-dropdown-menu').classList.remove('open');
  document.getElementById('btn-parallel-dropdown').classList.remove('active');
  setDropdownBackdrop(false);
}

function toggleParallelDropdown(e) {
  e.stopPropagation();
  const menu = document.getElementById('parallel-dropdown-menu');
  const arrow = document.getElementById('btn-parallel-dropdown');
  const isOpen = menu.classList.contains('open');
  if (!isOpen) { closeCommentaryDropdown(); closeDictionaryDropdown(); }
  menu.classList.toggle('open', !isOpen);
  arrow.classList.toggle('active', !isOpen);
  setDropdownBackdrop(!isOpen);
}

function togglePillDropdown(e, menuId) {
  e.stopPropagation();
  const menu = document.getElementById(menuId);
  if (!menu) return;
  const isOpen = menu.classList.contains('open');
  document.querySelectorAll('.pill-dropdown').forEach(m => m.classList.remove('open'));
  closeParallelDropdown(); closeCommentaryDropdown(); closeTranslationDropdown(); closeDictionaryDropdown();
  if (!isOpen) menu.classList.add('open');
}

// Close dropdowns when clicking outside or tapping backdrop
document.addEventListener('click', () => {
  closeParallelDropdown(); closeCommentaryDropdown(); closeTranslationDropdown(); closeDictionaryDropdown();
  document.querySelectorAll('.pill-dropdown').forEach(m => m.classList.remove('open'));
});
document.getElementById && document.addEventListener('DOMContentLoaded', () => {
  const bd = document.getElementById('dropdown-backdrop');
  if (bd) bd.addEventListener('click', () => { closeParallelDropdown(); closeCommentaryDropdown(); closeTranslationDropdown(); closeDictionaryDropdown(); });
});

function openParallelWith(translation) {
  closeParallelDropdown();
  // Close other modes
  if (interlinearMode) {
    interlinearMode = false;
    document.body.classList.remove('interlinear-mode');
    document.getElementById('btn-interlinear').classList.remove('active');
  }
  if (commentaryMode) {
    commentaryMode = false;
    document.body.classList.remove('commentary-mode');
    document.getElementById('btn-commentary').classList.remove('active');
    document.getElementById('commentary-bar').style.display = 'none';
  }
  parallelTranslation = translation;
  parallelMode = true;
  document.body.classList.add('parallel-mode');
  document.getElementById('btn-parallel').classList.add('active');
  // Mark selected item
  document.querySelectorAll('.parallel-dropdown-item').forEach(el => {
    el.classList.toggle('selected', el.getAttribute('onclick') === `openParallelWith('${translation}')`);
  });
  checkRotationPrompt();
  syncFloatingBar();
  renderPassage();
}

function toggleParallelMode() {
  if (parallelMode) {
    // Close
    parallelMode = false;
    document.body.classList.remove('parallel-mode');
    document.getElementById('btn-parallel').classList.remove('active');
    document.querySelectorAll('.parallel-dropdown-item').forEach(el => el.classList.remove('selected'));
    syncFloatingBar();
    renderPassage();
  }
  // Opening via the main button (not dropdown) — open dropdown instead
  else {
    toggleParallelDropdown({ stopPropagation: () => {} });
  }
}

function closeParallelMode() {
  parallelMode = false;
  document.body.classList.remove('parallel-mode');
  document.getElementById('btn-parallel').classList.remove('active');
  document.querySelectorAll('.parallel-dropdown-item').forEach(el => el.classList.remove('selected'));
  syncFloatingBar();
  renderPassage();
}

function toggleInterlinearMode() {
  // Close parallel/commentary if open
  if (parallelMode) {
    parallelMode = false;
    document.body.classList.remove('parallel-mode');
    document.getElementById('btn-parallel').classList.remove('active');
  }
  if (commentaryMode) {
    commentaryMode = false;
    document.body.classList.remove('commentary-mode');
    document.getElementById('btn-commentary').classList.remove('active');
    document.getElementById('commentary-bar').style.display = 'none';
  }
  interlinearMode = !interlinearMode;
  document.body.classList.toggle('interlinear-mode', interlinearMode);
  document.getElementById('btn-interlinear').classList.toggle('active', interlinearMode);
  checkRotationPrompt();
  syncFloatingBar();
  renderPassage();
}

function closeInterlinearMode() {
  interlinearMode = false;
  document.body.classList.remove('interlinear-mode');
  document.getElementById('btn-interlinear').classList.remove('active');
  syncFloatingBar();
  renderPassage();
}

// ── Commentary mode ───────────────────────────────────────────────────────────

function closeCommentaryDropdown() {
  document.getElementById('commentary-dropdown-menu').classList.remove('open');
  document.getElementById('btn-commentary-dropdown').classList.remove('active');
  setDropdownBackdrop(false);
}

function toggleCommentaryDropdown(e) {
  e.stopPropagation();
  const menu  = document.getElementById('commentary-dropdown-menu');
  const arrow = document.getElementById('btn-commentary-dropdown');
  const isOpen = menu.classList.contains('open');
  if (!isOpen) { closeParallelDropdown(); closeDictionaryDropdown(); }
  menu.classList.toggle('open', !isOpen);
  arrow.classList.toggle('active', !isOpen);
  setDropdownBackdrop(!isOpen);
}

function openCommentaryWith(key) {
  closeCommentaryDropdown();
  // Close other modes
  if (parallelMode)    { parallelMode    = false; document.body.classList.remove('parallel-mode');    document.getElementById('btn-parallel').classList.remove('active'); document.querySelectorAll('.parallel-dropdown-item').forEach(el => el.classList.remove('selected')); }
  if (interlinearMode) { interlinearMode = false; document.body.classList.remove('interlinear-mode'); document.getElementById('btn-interlinear').classList.remove('active'); }

  currentCommentary = key;
  commentaryMode    = true;
  document.body.classList.add('commentary-mode');
  document.getElementById('btn-commentary').classList.add('active');

  // Mark selected
  document.querySelectorAll('#commentary-dropdown-menu .parallel-dropdown-item').forEach(el => {
    el.classList.toggle('selected', el.getAttribute('onclick') === `openCommentaryWith('${key}')`);
  });

  updateCommentaryBar(key);
  checkRotationPrompt();
  syncFloatingBar();
  renderPassage();
}

function toggleCommentaryMode() {
  if (commentaryMode) {
    closeCommentaryMode();
  } else {
    toggleCommentaryDropdown({ stopPropagation: () => {} });
  }
}

function closeCommentaryMode() {
  commentaryMode = false;
  document.body.classList.remove('commentary-mode');
  document.getElementById('btn-commentary').classList.remove('active');
  document.querySelectorAll('#commentary-dropdown-menu .parallel-dropdown-item').forEach(el => el.classList.remove('selected'));
  document.getElementById('commentary-bar').style.display = 'none';
  syncFloatingBar();
  renderPassage();
}

function updateCommentaryBar(key) {
  const info = COMMENTARY_INFO[key];
  if (!info) return;
  const bar = document.getElementById('commentary-bar');
  if (bar) bar.style.display = 'flex';
  const nameEl = document.getElementById('commentary-bar-name');
  if (nameEl) nameEl.textContent = info.name;
  const title = document.getElementById('commentary-popup-title');
  const body  = document.getElementById('commentary-popup-body');
  if (title) title.textContent = `${info.name} (${info.year})`;
  if (body)  body.textContent  = `Author: ${info.author}\n\n${info.body}`;
}

function toggleCommentaryInfo() {
  const btn = document.getElementById('commentary-info-btn');
  if (btn) btn.classList.toggle('open');
}

document.addEventListener('click', e => {
  const btn = document.getElementById('commentary-info-btn');
  if (btn && !btn.contains(e.target)) btn.classList.remove('open');
});

// ── Commentary API loader ─────────────────────────────────────────────────────
// Cache keyed by "commentary|bookCode|chapter" — avoids re-fetching on nav

function extractCommentaryVerses(contentArray) {
  const result = {};
  if (!Array.isArray(contentArray)) return result;
  let currentVerse = null;
  const parts = [];
  for (const item of contentArray) {
    if (item.type === 'verse' && item.number) {
      if (currentVerse !== null && parts.length > 0) {
        result[String(currentVerse)] = parts.join(' ').trim();
      }
      currentVerse = item.number;
      parts.length = 0;
      if (Array.isArray(item.content)) {
        for (const c of item.content) {
          if (typeof c === 'string' && c.trim()) parts.push(c.trim());
          else if (c?.content) {
            const inner = Array.isArray(c.content) ? c.content.join(' ') : String(c.content);
            if (inner.trim()) parts.push(inner.trim());
          }
        }
      }
    } else if (Array.isArray(item.content) && currentVerse !== null) {
      for (const c of item.content) {
        if (typeof c === 'string' && c.trim()) parts.push(c.trim());
      }
    }
  }
  if (currentVerse !== null && parts.length > 0) {
    result[String(currentVerse)] = parts.join(' ').trim();
  }
  return result;
}

async function loadCommentaryChapter(key, bookName, chapter) {
  const bookCode = getHelloaoBookCode(bookName);
  if (!bookCode) throw new Error(`Unknown book: ${bookName}`);
  const cacheKey = `${key}|${bookCode}|${chapter}`;
  if (COMMENTARY_CACHE[cacheKey]) return COMMENTARY_CACHE[cacheKey];

  if (LOCAL_COMMENTARIES.has(key)) {
    // Load local JSON file once per session, then slice the needed chapter
    if (!LOCAL_COMMENTARY_FULL[key]) {
      // 9-31 MB files: retry, since a mobile connection can drop mid-download
      let lastErr;
      for (let attempt = 0; attempt < 3 && !LOCAL_COMMENTARY_FULL[key]; attempt++) {
        try {
          const res = await fetch(`/${key}.json`);
          if (!res.ok) throw new Error(`Failed to load ${key} commentary (${res.status})`);
          const ct = res.headers.get('content-type') || '';
          if (!ct.includes('json') && !ct.includes('octet')) {
            throw new Error(`Unexpected response loading ${key} commentary`);
          }
          LOCAL_COMMENTARY_FULL[key] = await res.json();
        } catch (e) {
          lastErr = e;
          await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
        }
      }
      if (!LOCAL_COMMENTARY_FULL[key]) {
        throw new Error(`Couldn't download the ${key.replace(/-/g, ' ')} commentary (large file) — check your connection and try again.`);
      }
    }
    const verses = LOCAL_COMMENTARY_FULL[key]?.[bookName]?.[String(chapter)] || {};
    COMMENTARY_CACHE[cacheKey] = verses;
    return verses;
  }

  // Helloao API for john-gill, keil-delitzsch, tyndale
  const url = `https://bible.helloao.org/api/c/${key}/${bookCode}/${chapter}.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Commentary API returned ${res.status}`);
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('json')) {
    throw new Error(`Commentary unavailable for this passage`);
  }
  const data    = await res.json();
  const content = data.chapter?.content || [];
  const verses  = extractCommentaryVerses(content);
  COMMENTARY_CACHE[cacheKey] = verses;
  return verses;
}

// ── Render commentary passage ─────────────────────────────────────────────────
// ── Row alignment for the two-column modes (parallel, interlinear) ──
// Every verse block carries data-align="<verse>". We measure where each verse starts in both columns
// and insert blank spacers so verse N starts at the same height in each; the column whose verse is
// shorter simply gets empty space below it. Reads happen before any writes. Single-column phone
// layout (<= 640px) has nothing to align, so spacers are only removed there.
function alignRows(area) {
  if (!area) return;
  area.querySelectorAll('.align-spacer').forEach(s => s.remove());
  const cols = area.querySelectorAll(':scope > .parallel-col');
  if (cols.length !== 2 || window.matchMedia('(max-width: 640px)').matches) return;
  const lists = [...cols].map(col => [...col.querySelectorAll('[data-align]')]);
  const tops = lists.map(list => new Map(list.map(b => [parseInt(b.dataset.align, 10), b.getBoundingClientRect().top])));
  const verses = [...new Set(lists.flat().map(b => parseInt(b.dataset.align, 10)))].sort((a, b) => a - b);
  const shift = [0, 0];
  verses.forEach(n => {
    const present = [0, 1].filter(i => tops[i].has(n));
    const target = Math.max(...present.map(i => tops[i].get(n) + shift[i]));
    present.forEach(i => {
      const extra = target - (tops[i].get(n) + shift[i]);
      if (extra < 0.5) return;
      const spacer = document.createElement('div');
      spacer.className = 'align-spacer';
      spacer.setAttribute('aria-hidden', 'true');
      spacer.style.height = extra + 'px';
      lists[i].find(b => parseInt(b.dataset.align, 10) === n).before(spacer);
      shift[i] += extra;
    });
  });
}
let alignResizeTimer = null;
let _alignLastWidth = window.innerWidth;
window.addEventListener('resize', () => {
  // Height-only resizes (mobile toolbar collapsing while scrolling) don't change wrapping.
  if (window.innerWidth === _alignLastWidth) return;
  _alignLastWidth = window.innerWidth;
  clearTimeout(alignResizeTimer);
  alignResizeTimer = setTimeout(() => alignRows(document.getElementById('verses-area')), 150);
});

async function renderCommentaryPassage(area, token) {
  area.innerHTML = '<div class="state-msg"><div class="spinner"></div><p>Loading commentary…</p></div>';
  const info    = COMMENTARY_INFO[currentCommentary];
  const bookNum = BOOKS.findIndex(b => b.name === currentBook.name) + 1;

  try {
    const [verses, chapterEntry] = await Promise.all([
      fetchChapter(currentBook, currentChapter, currentTranslation),
      loadCommentaryChapter(currentCommentary, currentBook.name, currentChapter),
    ]);
    if (token !== undefined && token !== renderToken) return; // navigation moved on — drop this stale result
    syncFloatingBar();
    area.innerHTML = '';

    // Left column — primary translation
    const colA  = document.createElement('div');
    colA.className = 'parallel-col';
    const headA = document.createElement('div');
    headA.className = 'parallel-col-header';
    headA.textContent = TRANSLATION_ABBR[currentTranslation] || currentTranslation.toUpperCase();
    colA.appendChild(headA);

    verses.forEach(v => {
      const block = document.createElement('div');
      block.className = 'parallel-verse-block' + (highlightVerse === v.verse ? ' highlighted' : '');
      block.dataset.verse = v.verse;
      const num = document.createElement('sup');
      num.className = 'parallel-verse-num';
      num.textContent = v.verse;
      num.style.cursor = 'pointer';
      num.addEventListener('click', e => { e.stopPropagation(); toggleVerseSelection(v.verse); });
      num.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); showVerseCtxMenu(e, v.verse); });
      let txt;
      if (STRONGS_TRANSLATIONS.has(currentTranslation) && v.rawHtml) {
        txt = document.createElement('span');
        txt.className = 'parallel-verse-text';
        txt.style.fontSize = fontSize + 'rem';
        const tokens = parseStrongsHtml(v.rawHtml);
        tokens.forEach(token => {
          if (token.type === 'word' && token.strongs) {
            const w = document.createElement('span');
            w.className = 'strongs-word'; w.textContent = token.text; w.dataset.strongs = token.strongs;
            w.addEventListener('click', e => { e.stopPropagation(); showStrongsPanel(token.strongs, w); });
            txt.appendChild(w);
          } else { txt.appendChild(document.createTextNode(token.text)); }
        });
      } else {
        txt = document.createElement('span');
        txt.className = 'parallel-verse-text';
        txt.style.fontSize = fontSize + 'rem';
        txt.textContent = v.text != null ? v.text : '';
      }
      block.appendChild(num); block.appendChild(txt);
      colA.appendChild(block);
    });

    // Right column — commentary with close button
    const colB  = document.createElement('div');
    colB.className = 'parallel-col';
    const headB = document.createElement('div');
    headB.className = 'parallel-col-header';
    headB.textContent = info.abbr;
    // K&D is OT only — warn if in NT
    if (currentCommentary === 'keil-delitzsch' && currentBook.testament === 'nt') {
      const warn = document.createElement('span');
      warn.style.cssText = 'font-size:0.6rem;font-weight:400;color:var(--charcoal-light);margin-left:8px;text-transform:none;letter-spacing:0;';
      warn.textContent = '(OT only)';
      headB.appendChild(warn);
    }
    const closeBtn = document.createElement('button');
    closeBtn.className = 'col-close-btn'; closeBtn.textContent = '✕'; closeBtn.title = 'Close commentary';
    closeBtn.addEventListener('click', closeCommentaryMode);
    headB.appendChild(closeBtn);
    colB.appendChild(headB);

    const commentaryEl = document.createElement('div');
    commentaryEl.className = 'commentary-chapter';

    if (!chapterEntry || Object.keys(chapterEntry).length === 0) {
      commentaryEl.textContent = 'No commentary available for this chapter.';
    } else {
      // All three commentaries are verse-level: { "1": "text", "2": "text" }
      const verseNums = Object.keys(chapterEntry).sort((a, b) => parseInt(a) - parseInt(b));
      verseNums.forEach(vs => {
        const block = document.createElement('div');
        block.className = 'commentary-verse-block';
        const label = document.createElement('span');
        label.className = 'commentary-verse-num';
        label.textContent = vs;
        const text = document.createElement('span');
        text.className = 'commentary-verse-text';
        text.textContent = chapterEntry[vs];
        block.appendChild(label); block.appendChild(text);
        commentaryEl.appendChild(block);
      });
    }

    colB.appendChild(commentaryEl);
    area.appendChild(colA);
    area.appendChild(colB);

    if (highlightVerse) setTimeout(() => scrollToVerse(highlightVerse), 80);
    else window.scrollTo({ top: 0, behavior: 'smooth' });

  } catch (e) {
    if (token !== undefined && token !== renderToken) return; // navigation moved on — drop this stale result
    area.innerHTML = `<div class="state-msg"><p>${e.message}</p></div>`;
    console.error(e);
  }
}

async function renderParallelPassage(area, token) {
  area.innerHTML = '<div class="state-msg"><div class="spinner"></div><p>Loading…</p></div>';

  try {
    const [versesA, versesB] = await Promise.all([
      fetchChapter(currentBook, currentChapter, currentTranslation),
      fetchChapter(currentBook, currentChapter, parallelTranslation)
    ]);

    if (token !== undefined && token !== renderToken) return; // navigation moved on — drop this stale result
    syncFloatingBar();
    area.innerHTML = '';

    // Build verse map for B keyed by verse number
    const mapB = {};
    versesB.forEach(v => mapB[v.verse] = v);

    // Left column — primary translation
    const colA = document.createElement('div');
    colA.className = 'parallel-col';
    const headA = document.createElement('div');
    headA.className = 'parallel-col-header';
    headA.textContent = TRANSLATION_ABBR[currentTranslation] || currentTranslation.toUpperCase();
    colA.appendChild(headA);

    // Right column — parallel translation with close button
    const colB = document.createElement('div');
    colB.className = 'parallel-col';
    const headB = document.createElement('div');
    headB.className = 'parallel-col-header';
    headB.textContent = TRANSLATION_ABBR[parallelTranslation] || parallelTranslation.toUpperCase();
    const closeBtn = document.createElement('button');
    closeBtn.className = 'col-close-btn';
    closeBtn.textContent = '✕';
    closeBtn.title = 'Close parallel view';
    closeBtn.addEventListener('click', closeParallelMode);
    headB.appendChild(closeBtn);
    colB.appendChild(headB);

    versesA.forEach(v => {
      // ── Left column: primary translation — full Strong's + context menu ──
      const blockA = document.createElement('div');
      blockA.className = 'parallel-verse-block' + (highlightVerse === v.verse ? ' highlighted' : '');
      blockA.dataset.verse = v.verse;
      blockA.dataset.align = v.verse;

      const numA = document.createElement('sup');
      numA.className = 'parallel-verse-num';
      numA.textContent = v.verse;
      numA.style.cursor = 'pointer';
      numA.addEventListener('click', e => {
        e.stopPropagation();
        toggleVerseSelection(v.verse);
      });
      numA.addEventListener('contextmenu', e => {
        e.preventDefault(); e.stopPropagation(); showVerseCtxMenu(e, v.verse);
      });

      let txtA;
      if (STRONGS_TRANSLATIONS.has(currentTranslation) && v.rawHtml) {
        txtA = document.createElement('span');
        txtA.className = 'parallel-verse-text';
        txtA.style.fontSize = fontSize + 'rem';
        const tokens = parseStrongsHtml(v.rawHtml);
        tokens.forEach(token => {
          if (token.type === 'word' && token.strongs) {
            const w = document.createElement('span');
            w.className = 'strongs-word';
            w.textContent = token.text;
            w.dataset.strongs = token.strongs;
            w.addEventListener('click', e => { e.stopPropagation(); showStrongsPanel(token.strongs, w); });
            txtA.appendChild(w);
          } else {
            txtA.appendChild(document.createTextNode(token.text));
          }
        });
      } else {
        txtA = document.createElement('span');
        txtA.className = 'parallel-verse-text';
        txtA.style.fontSize = fontSize + 'rem';
        txtA.textContent = v.text;
      }

      blockA.appendChild(numA);
      blockA.appendChild(txtA);
      colA.appendChild(blockA);

      // ── Right column: parallel translation — plain text only ──
      const vB = mapB[v.verse];
      const blockB = document.createElement('div');
      blockB.className = 'parallel-verse-block' + (highlightVerse === v.verse ? ' highlighted' : '');
      blockB.dataset.align = v.verse;
      const numB = document.createElement('sup');
      numB.className = 'parallel-verse-num';
      numB.textContent = v.verse;
      const txtB = document.createElement('span');
      txtB.className = 'parallel-verse-text';
      txtB.style.fontSize = fontSize + 'rem';
      txtB.textContent = vB ? stripStrongsNumbers(vB.text) : '';
      blockB.appendChild(numB);
      blockB.appendChild(txtB);
      colB.appendChild(blockB);
    });

    area.appendChild(colA);
    area.appendChild(colB);

    alignRows(area);
    if (document.fonts) document.fonts.ready.then(() => alignRows(area));
    if (highlightVerse) setTimeout(() => scrollToVerse(highlightVerse), 80);
    else window.scrollTo({ top: 0, behavior: 'smooth' });

  } catch(e) {
    if (token !== undefined && token !== renderToken) return; // navigation moved on — drop this stale result
    area.innerHTML = '<div class="state-msg"><p>Could not load passage.</p></div>';
  }
}


async function renderInterlinearPassage(area, token) {
  area.innerHTML = '<div class="state-msg"><div class="spinner"></div><p>Loading interlinear…</p></div>';

  const lang    = currentBook.testament === 'nt' ? 'greek' : 'hebrew';
  const edition = lang === 'greek' ? getNTEdition(currentTranslation) : null;
  const bookNum = BOOKS.findIndex(b => b.name === currentBook.name) + 1;

  // Build column header label with manuscript name
  const msKey   = TRANSLATION_MANUSCRIPTS[currentTranslation]?.[lang === 'greek' ? 'nt' : 'ot'];
  const msName  = msKey ? (MANUSCRIPTS[msKey]?.name || msKey) : '';
  const colBLabel = lang === 'greek'
    ? `GREEK INTERLINEAR — ${msName}`
    : `HEBREW INTERLINEAR — ${msName}`;

  try {
    const verses = await fetchChapter(currentBook, currentChapter, currentTranslation);
    if (token !== undefined && token !== renderToken) return; // navigation moved on — drop this stale result
    syncFloatingBar();
    area.innerHTML = '';

    // Left column — primary translation
    const colA = document.createElement('div');
    colA.className = 'parallel-col';
    const headA = document.createElement('div');
    headA.className = 'parallel-col-header';
    headA.textContent = TRANSLATION_ABBR[currentTranslation] || currentTranslation.toUpperCase();
    colA.appendChild(headA);

    verses.forEach(v => {
      const block = document.createElement('div');
      block.className = 'parallel-verse-block' + (highlightVerse === v.verse ? ' highlighted' : '');
      block.dataset.verse = v.verse;
      block.dataset.align = v.verse;
      const num = document.createElement('sup');
      num.className = 'parallel-verse-num';
      num.textContent = v.verse;
      num.style.cursor = 'pointer';
      num.addEventListener('click', e => {
        e.stopPropagation();
        toggleVerseSelection(v.verse);
      });
      num.addEventListener('contextmenu', e => {
        e.preventDefault(); e.stopPropagation(); showVerseCtxMenu(e, v.verse);
      });
      let txt;
      if (STRONGS_TRANSLATIONS.has(currentTranslation) && v.rawHtml) {
        txt = document.createElement('span');
        txt.className = 'parallel-verse-text';
        txt.style.fontSize = fontSize + 'rem';
        const tokens = parseStrongsHtml(v.rawHtml);
        tokens.forEach(token => {
          if (token.type === 'word' && token.strongs) {
            const w = document.createElement('span');
            w.className = 'strongs-word';
            w.textContent = token.text;
            w.dataset.strongs = token.strongs;
            w.addEventListener('click', e => { e.stopPropagation(); showStrongsPanel(token.strongs, w); });
            txt.appendChild(w);
          } else {
            txt.appendChild(document.createTextNode(token.text));
          }
        });
      } else {
        txt = document.createElement('span');
        txt.className = 'parallel-verse-text';
        txt.style.fontSize = fontSize + 'rem';
        txt.textContent = v.text != null ? v.text : '';
      }
      block.appendChild(num);
      block.appendChild(txt);
      colA.appendChild(block);
    });

    // Right column — interlinear with close button
    const colB = document.createElement('div');
    colB.className = 'parallel-col';
    const headB = document.createElement('div');
    headB.className = 'parallel-col-header';
    headB.textContent = colBLabel;
    const closeBtn = document.createElement('button');
    closeBtn.className = 'col-close-btn';
    closeBtn.textContent = '✕';
    closeBtn.title = 'Close interlinear';
    closeBtn.addEventListener('click', closeInterlinearMode);
    headB.appendChild(closeBtn);
    colB.appendChild(headB);

    area.appendChild(colA);
    area.appendChild(colB);

    await renderInterlinearColumn(colB, bookNum, currentChapter, lang, edition);

    alignRows(area);
    if (document.fonts) document.fonts.ready.then(() => alignRows(area));
    if (highlightVerse) setTimeout(() => scrollToVerse(highlightVerse), 80);
    else window.scrollTo({ top: 0, behavior: 'smooth' });

  } catch(e) {
    if (token !== undefined && token !== renderToken) return; // navigation moved on — drop this stale result
    area.innerHTML = '<div class="state-msg"><p>Could not load interlinear data.</p></div>';
    console.error(e);
  }
}

let ctxVerseNum = null;

function showVerseCtxMenu(e, verseNum) {
  ctxVerseNum = verseNum;
  const menu = document.getElementById('verse-ctx-menu');
  menu.classList.add('visible');

  // Position near the click but keep within viewport
  const x = Math.min(e.clientX, window.innerWidth - 200);
  const y = Math.min(e.clientY, window.innerHeight - 90);
  menu.style.left = x + 'px';
  menu.style.top  = y + 'px';
}

function hideVerseCtxMenu() {
  document.getElementById('verse-ctx-menu').classList.remove('visible');
  ctxVerseNum = null;
}

function ctxSelect() {
  if (ctxVerseNum !== null) toggleVerseSelection(ctxVerseNum);
  hideVerseCtxMenu();
}

function ctxXref() {
  if (ctxVerseNum !== null) openXrefPanel(currentBook.name, currentChapter, ctxVerseNum);
  hideVerseCtxMenu();
}

// Close context menu on any click outside it
document.addEventListener('click', e => {
  const menu = document.getElementById('verse-ctx-menu');
  if (menu.classList.contains('visible') && !menu.contains(e.target)) {
    hideVerseCtxMenu();
  }
});

// ── Cross-Reference Panel ──
let xrefData = null; // loaded once
let xrefShowAll = false;
let xrefMinScore = 0;
const XREF_DEFAULT_COUNT = 15;

function toggleXrefInfo() {
  document.getElementById('xref-info-btn').classList.toggle('open');
}

function setXrefFilter(score, btn) {
  xrefMinScore = score;
  xrefShowAll = false;
  document.querySelectorAll('.xref-filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const ref = document.getElementById('xref-panel-ref').textContent;
  const parts = ref.match(/^(.+)\s+(\d+):(\d+)$/);
  if (parts && xrefData) {
    const key = `${parts[1]}|${parts[2]}|${parts[3]}`;
    const refs = xrefData[key] || [];
    renderXrefs(refs, parts[1], parseInt(parts[2]), parseInt(parts[3]));
  }
}

function openXrefPanel(bookName, chapter, verse) {
  xrefShowAll = false;
  xrefMinScore = 0;
  document.querySelectorAll('.xref-filter-btn').forEach((b, i) => b.classList.toggle('active', i === 0));
  document.getElementById('xref-panel').classList.add('visible');
  document.body.classList.add('xref-open');
  document.getElementById('xref-panel-ref').textContent = `${bookName} ${chapter}:${verse}`;
  loadAndShowXrefs(bookName, chapter, verse);
}

function closeXrefPanel() {
  document.getElementById('xref-panel').classList.remove('visible');
  document.body.classList.remove('xref-open');
  const infoBtn = document.getElementById('xref-info-btn');
  if (infoBtn) infoBtn.classList.remove('open');
}

// Cross-refs from selection bar — use first selected verse
function selectionXref() {
  const sorted = Array.from(selectedVerses).sort((a, b) => a - b);
  if (sorted.length > 0) openXrefPanel(currentBook.name, currentChapter, sorted[0]);
}

async function loadAndShowXrefs(bookName, chapter, verse) {
  const body = document.getElementById('xref-panel-body');
  body.innerHTML = '<div class="xref-loading"><div class="spinner"></div><p>Loading…</p></div>';

  // Load crossrefs.json once
  if (!xrefData) {
    try {
      const res = await fetch('crossrefs.json');
      if (!res.ok) throw new Error('not found');
      xrefData = await res.json();
    } catch(e) {
      body.innerHTML = '<div class="xref-placeholder">Could not load cross-reference data.</div>';
      return;
    }
  }

  const key = `${bookName}|${chapter}|${verse}`;
  const refs = xrefData[key] || [];

  if (!refs.length) {
    body.innerHTML = '<div class="xref-placeholder">No cross-references found for this verse.</div>';
    return;
  }

  // Pre-fetch ALL unique chapters referenced so verse text is available for any filter/sort combo
  const fetchQueue = new Map();
  for (const [toKey] of refs) {
    const [toBook, toCh] = toKey.split('|');
    const bookObj = BOOKS.find(b => b.name === toBook);
    if (!bookObj) continue;
    const bookNum = getBollsBookNum(bookObj);
    const chNum   = parseInt(toCh);
    if (!BIBLE_CACHE[currentTranslation]?.[bookNum]?.[chNum]) {
      fetchQueue.set(`${toBook}|${toCh}`, { bookObj, chNum });
    }
  }
  if (fetchQueue.size) {
    await Promise.allSettled(
      [...fetchQueue.values()].map(({ bookObj, chNum }) =>
        fetchChapter(bookObj, chNum, currentTranslation).catch(() => {})
      )
    );
  }

  renderXrefs(refs, bookName, chapter, verse);
}

function renderXrefs(refs, bookName, chapter, verse) {
  const body = document.getElementById('xref-panel-body');

  // Filter by minimum score, then sort by relevance (highest first)
  const filtered = refs.filter(([, score]) => score >= xrefMinScore);
  const sorted   = [...filtered].sort((a, b) => b[1] - a[1]);

  const toShow  = xrefShowAll ? sorted : sorted.slice(0, XREF_DEFAULT_COUNT);
  const hasMore = !xrefShowAll && sorted.length > XREF_DEFAULT_COUNT;

  if (!sorted.length) {
    body.innerHTML = '<div class="xref-placeholder">No references match the selected score filter.</div>';
    return;
  }

  let html = '';
  for (const [toKey] of toShow) {
    const [toBook, toCh, toVerse] = toKey.split('|');
    const label = `${toBook} ${toCh}:${toVerse}`;
    const bookIdx = BOOKS.findIndex(b => b.name === toBook);
    let verseText = '';
    if (bookIdx >= 0 && BIBLE_CACHE[currentTranslation]) {
      const val = BIBLE_CACHE[currentTranslation]?.[bookIdx + 1]?.[toCh]?.[toVerse];
      if (val) verseText = typeof val === 'object' ? stripStrongsNumbers(val.t) : val;
    }

    html += `<button class="xref-result" onclick="goToXref('${toBook}',${toCh},${toVerse})">
      <div class="xref-result-ref">${label}</div>
      ${verseText ? `<div class="xref-result-text">${verseText}</div>` : ''}
    </button>`;
  }

  if (hasMore) {
    html += `<button class="xref-show-all" onclick="showAllXrefs('${bookName}',${chapter},${verse})">
      Show all ${sorted.length} references
    </button>`;
  }

  body.innerHTML = html;
}

async function showAllXrefs(bookName, chapter, verse) {
  xrefShowAll = true;
  const key = `${bookName}|${chapter}|${verse}`;
  const refs = xrefData[key] || [];
  // Fetch any chapters not yet in cache for the full list
  const fetchQueue = new Map();
  for (const [toKey] of refs) {
    const [toBook, toCh] = toKey.split('|');
    const bookObj = BOOKS.find(b => b.name === toBook);
    if (!bookObj) continue;
    const bookNum = getBollsBookNum(bookObj);
    const chNum = parseInt(toCh);
    if (!BIBLE_CACHE[currentTranslation]?.[bookNum]?.[chNum]) {
      fetchQueue.set(`${toBook}|${toCh}`, { bookObj, chNum });
    }
  }
  if (fetchQueue.size) {
    await Promise.allSettled(
      [...fetchQueue.values()].map(({ bookObj, chNum }) =>
        fetchChapter(bookObj, chNum, currentTranslation).catch(() => {})
      )
    );
  }
  renderXrefs(refs, bookName, chapter, verse);
}

function goToXref(bookName, chapter, verse) {
  const book = BOOKS.find(b => b.name === bookName);
  if (!book) return;
  currentBook = book;
  currentChapter = parseInt(chapter);
  currentTestament = book.testament;
  highlightVerse = parseInt(verse);

  document.getElementById('btn-ot').classList.toggle('active', book.testament === 'ot');
  document.getElementById('btn-nt').classList.toggle('active', book.testament === 'nt');
  populateBookSelect();
  populateChapterSelect();
  populateVerseSelect(verse);
  savePosition();
  renderPassage();
}


// ── Doré plates (WEB+) ─────────────────────────────────────────────────────
// plates.json is built by SCRIPTS/dore-plates-map.mjs + SCRIPTS/build-dore-plates.mjs.
// Only plates that already have an image file are shown, so a half-built set is safe.
// Plates come from two sources that are merged into one index. Doré's plates.json is primary; Schnorr's
// plates-schnorr.json only fills passages Doré did not illustrate (its duplicates carry skip:true, set by
// SCRIPTS/schnorr-infill.mjs, and are ignored here). Each plate keeps its own credit. If one source is
// missing the other still works.
const PLATE_SOURCES = ['plates.json', 'plates-schnorr.json'];
let PLATES_INDEX = null, PLATES_LOADING = null;
function loadPlates() {
  if (PLATES_INDEX) return Promise.resolve(PLATES_INDEX);
  if (!PLATES_LOADING) {
    PLATES_LOADING = Promise.all(PLATE_SOURCES.map(src =>
      fetch(src)
        .then(r => { if (!r.ok) throw new Error(src + ' ' + r.status); return r.json(); })
        .catch(e => { console.warn('Plates unavailable (' + src + '):', e); return null; })
    )).then(docs => {
      const idx = { credit: 'Gustave Doré, 1866', byChapter: {} };
      let any = false;
      docs.forEach((doc, order) => {
        if (!doc) return;
        for (const p of doc.plates || []) {
          if (!p.file || p.skip) continue;
          any = true;
          const q = Object.assign({ credit: doc.credit || '', order }, p);
          const k = q.book + '|' + q.ch;
          (idx.byChapter[k] = idx.byChapter[k] || []).push(q);
        }
      });
      if (!any) { PLATES_LOADING = null; return null; }        // nothing loaded: try again next time
      for (const k in idx.byChapter) idx.byChapter[k].sort((a, b) => a.vEnd - b.vEnd || a.v - b.v || a.order - b.order);
      return (PLATES_INDEX = idx);
    });
  }
  return PLATES_LOADING;
}
function plateRef(p) { return p.book + ' ' + p.ch + ':' + p.v + (p.vEnd > p.v ? '\u2013' + p.vEnd : ''); }
function buildPlateFigure(p, credit, pres) {
  credit = p.credit || credit;                       // each plate carries its own artist credit
  const fig = document.createElement('figure');
  fig.className = pres ? 'pres-plate' : 'dore-plate';
  fig.dataset.plate = p.id;
  const img = document.createElement('img');
  img.src = p.file;
  img.alt = p.title + ' \u2014 ' + plateRef(p);
  img.loading = 'lazy';
  img.decoding = 'async';
  if (p.w && p.h) { img.width = p.w; img.height = p.h; }
  img.addEventListener('error', () => fig.remove());          // offline and not cached: drop quietly
  if (!pres) {
    img.addEventListener('click', () => openPlateLightbox(p, credit));
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Enlarge plate: ' + p.title + ', ' + plateRef(p));
    img.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPlateLightbox(p, credit); }
    });
  }
  const cap = document.createElement('figcaption');
  [['dp-title', p.title], ['dp-ref', plateRef(p)], ['dp-credit', credit]].forEach(([cls, text]) => {
    const sp = document.createElement('span'); sp.className = cls; sp.textContent = text; cap.appendChild(sp);
  });
  fig.append(img, cap);
  return fig;
}
// Put each plate after the last verse of the range it illustrates.
async function insertPlates(container, bookName, chapter, pres) {
  const idx = await loadPlates();
  const list = idx && idx.byChapter[bookName + '|' + chapter];
  if (!list) return;
  const blocks = container.querySelectorAll(pres ? '.pres-verse-block' : '.verse-block');
  if (!blocks.length) return;
  const prefix = pres ? 'pv' : 'v';
  for (const p of list) {
    let ref = container.querySelector('#' + prefix + p.vEnd) || blocks[blocks.length - 1];
    while (ref.nextElementSibling && ref.nextElementSibling.dataset && ref.nextElementSibling.dataset.plate) ref = ref.nextElementSibling;
    ref.after(buildPlateFigure(p, idx.credit, pres));
  }
}
let plateLightboxOpener = null;
function plateLightboxKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); closePlateLightbox(); }
  // The close button is the only control inside the dialog: keep Tab from leaving it
  else if (e.key === 'Tab') { e.preventDefault(); const c = document.querySelector('#dore-lightbox .dore-lightbox-close'); if (c) c.focus(); }
}
function closePlateLightbox() {
  const b = document.getElementById('dore-lightbox');
  if (b) b.remove();
  document.removeEventListener('keydown', plateLightboxKey);
  if (plateLightboxOpener && document.contains(plateLightboxOpener)) plateLightboxOpener.focus();
  plateLightboxOpener = null;
}
function openPlateLightbox(p, credit) {
  closePlateLightbox();
  plateLightboxOpener = document.activeElement;
  const box = document.createElement('div');
  box.className = 'dore-lightbox'; box.id = 'dore-lightbox';
  const caption = p.title + ' · ' + plateRef(p) + ' · ' + credit;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', caption);
  const close = document.createElement('button');
  close.className = 'dore-lightbox-close'; close.type = 'button';
  close.setAttribute('aria-label', 'Close enlarged plate');
  close.textContent = '✕';
  const img = document.createElement('img'); img.src = p.file; img.alt = p.title + ' — ' + plateRef(p);
  const cap = document.createElement('div'); cap.className = 'dore-lightbox-cap'; cap.textContent = caption;
  box.append(close, img, cap);
  box.addEventListener('click', closePlateLightbox);
  document.body.appendChild(box);
  close.focus();
  document.addEventListener('keydown', plateLightboxKey);
}

let presFontSize = 2.2;

function enterPresentationMode() {
  closeSearchPanel();
  renderPresVerses();
  document.body.classList.add('pres-mode');
  window.scrollTo(0, 0);
  const el = document.documentElement;
  if (el.requestFullscreen) el.requestFullscreen();
  else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
}

function exitPresentationMode() {
  document.body.classList.remove('pres-mode');
  if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
  else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
}

function adjustPresFont(delta) {
  presFontSize = Math.min(5, Math.max(1.2, parseFloat((presFontSize + delta).toFixed(1))));
  document.querySelectorAll('.pres-verse-text').forEach(el => {
    el.style.fontSize = presFontSize + 'rem';
  });
}

async function renderPresVerses() {
  const versesEl = document.getElementById('pres-verses');
  versesEl.innerHTML = '<div class="state-msg"><div class="spinner"></div><p>Loading…</p></div>';

  document.getElementById('pres-ref').textContent = `${currentBook.name} ${currentChapter}`;
  document.getElementById('pres-translation').textContent = TRANSLATIONS[currentTranslation];
  document.getElementById('pres-chapter-label').textContent = `${currentBook.name} ${currentChapter}`;

  const bookIdx = BOOKS.indexOf(currentBook);
  const isFirst = bookIdx === 0 && currentChapter === 1;
  const isLast  = bookIdx === BOOKS.length - 1 && currentChapter === currentBook.chapters;
  document.getElementById('pres-prev').disabled = isFirst;
  document.getElementById('pres-next').disabled = isLast;

  try {
    const verses = await fetchChapter(currentBook, currentChapter, currentTranslation);
    versesEl.innerHTML = '';
    window.scrollTo(0, 0);

    verses.forEach(v => {
      const block = document.createElement('div');
      block.className = 'pres-verse-block' + (highlightVerse === v.verse ? ' pres-highlighted' : '');
      block.id = 'pv' + v.verse;

      const num = document.createElement('sup');
      num.className = 'pres-verse-num';
      num.textContent = v.verse;

      const txt = document.createElement('span');
      txt.className = 'pres-verse-text';
      txt.style.fontSize = presFontSize + 'rem';
      txt.textContent = stripStrongsNumbers(v.text);

      block.appendChild(num);
      block.appendChild(txt);
      versesEl.appendChild(block);
    });

    if (PLATE_TRANSLATIONS.has(currentTranslation)) {
      await insertPlates(versesEl, currentBook.name, currentChapter, true);
    }
    if (highlightVerse) {
      const el = document.getElementById('pv' + highlightVerse);
      if (el) el.scrollIntoView({ block: 'center' });
    }
  } catch(e) {
    versesEl.innerHTML = '<div class="state-msg"><p>Could not load passage.</p></div>';
  }
}

async function presGoChapter(dir) {
  let bookIdx = BOOKS.indexOf(currentBook);
  let ch = currentChapter + dir;

  if (ch < 1) {
    bookIdx--;
    if (bookIdx < 0) return;
    currentBook = BOOKS[bookIdx];
    currentTestament = currentBook.testament;
    ch = currentBook.chapters;
  } else if (ch > currentBook.chapters) {
    bookIdx++;
    if (bookIdx >= BOOKS.length) return;
    currentBook = BOOKS[bookIdx];
    currentTestament = currentBook.testament;
    ch = 1;
  }

  currentChapter = ch;
  highlightVerse = null;
  populateBookSelect();
  populateChapterSelect();
  populateVerseSelect(0);
  savePosition();
  await renderPresVerses();
}

// Keyboard navigation — left/right arrows for chapter, Escape to exit
document.addEventListener('keydown', e => {
  if (!document.body.classList.contains('pres-mode')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); presGoChapter(1); }
  if (e.key === 'ArrowLeft')  { e.preventDefault(); presGoChapter(-1); }
  if (e.key === 'Escape') exitPresentationMode();
});

document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) {
    document.body.classList.remove('pres-mode');
  }
});


const SEARCH_TRANSLATIONS = Object.keys(TRANSLATIONS).filter(t => t !== 'nkjv' && !TRANSLATION_SOURCE[t]);

// ── Search pagination state ───────────────────────────────────────────────────
const SEARCH_PAGE_SIZE   = 25;
let searchResultsCache   = [];
let searchCurrentPage    = 0;
let searchContextQuery   = '';
let searchContextPattern = null;
let searchContextT       = '';
let searchContextLabel   = '';
let searchContextStrongs = '';

// ── Search filter data ────────────────────────────────────────────────────────
const SEARCH_SECTIONS = {
  ot: [
    { id: 'law',           label: 'Law',                  books: ['Genesis','Exodus','Leviticus','Numbers','Deuteronomy'] },
    { id: 'history',       label: 'History',              books: ['Joshua','Judges','Ruth','1 Samuel','2 Samuel','1 Kings','2 Kings','1 Chronicles','2 Chronicles','Ezra','Nehemiah','Esther'] },
    { id: 'poetry',        label: 'Poetry & Wisdom',      books: ['Job','Psalms','Proverbs','Ecclesiastes','Song of Solomon'] },
    { id: 'major-prophets',label: 'Major Prophets',       books: ['Isaiah','Jeremiah','Lamentations','Ezekiel','Daniel'] },
    { id: 'minor-prophets',label: 'Minor Prophets',       books: ['Hosea','Joel','Amos','Obadiah','Jonah','Micah','Nahum','Habakkuk','Zephaniah','Haggai','Zechariah','Malachi'] },
  ],
  nt: [
    { id: 'gospels',       label: 'Gospels',              books: ['Matthew','Mark','Luke','John'] },
    { id: 'acts',          label: 'Acts',                 books: ['Acts'] },
    { id: 'pauline',       label: 'Pauline Epistles',     books: ['Romans','1 Corinthians','2 Corinthians','Galatians','Ephesians','Philippians','Colossians','1 Thessalonians','2 Thessalonians','1 Timothy','2 Timothy','Titus','Philemon'] },
    { id: 'general',       label: 'General Epistles',     books: ['Hebrews','James','1 Peter','2 Peter','1 John','2 John','3 John','Jude'] },
    { id: 'prophecy',      label: 'Prophecy',             books: ['Revelation'] },
  ],
};

function getSectionForBook(bookName) {
  for (const [, sections] of Object.entries(SEARCH_SECTIONS)) {
    for (const sec of sections) {
      if (sec.books.includes(bookName)) return sec;
    }
  }
  return null;
}

function getTestamentForBook(bookName) {
  const book = BOOKS.find(b => b.name === bookName);
  return book ? book.testament : null;
}

function populateFilterSections(testament) {
  const sel = document.getElementById('filter-section');
  const cur = sel.value;
  sel.innerHTML = '<option value="">All</option>';
  const sections = testament ? (SEARCH_SECTIONS[testament] || []) : [...SEARCH_SECTIONS.ot, ...SEARCH_SECTIONS.nt];
  sections.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id; opt.textContent = s.label;
    sel.appendChild(opt);
  });
  if ([...sel.options].some(o => o.value === cur)) sel.value = cur;
  populateFilterBooks(testament, sel.value);
}

function populateFilterBooks(testament, sectionId) {
  const sel = document.getElementById('filter-book');
  const cur = sel.value;
  sel.innerHTML = '<option value="">All</option>';
  let books = [];
  if (sectionId) {
    const allSections = [...SEARCH_SECTIONS.ot, ...SEARCH_SECTIONS.nt];
    const sec = allSections.find(s => s.id === sectionId);
    if (sec) books = sec.books;
  } else if (testament) {
    const sections = SEARCH_SECTIONS[testament] || [];
    books = sections.flatMap(s => s.books);
  } else {
    books = BOOKS.map(b => b.name);
  }
  books.forEach(name => {
    const opt = document.createElement('option');
    opt.value = name; opt.textContent = name;
    sel.appendChild(opt);
  });
  if ([...sel.options].some(o => o.value === cur)) sel.value = cur;
}

function onFilterTestamentChange() {
  const testament = document.getElementById('filter-testament').value;
  document.getElementById('filter-section').value = '';
  document.getElementById('filter-book').value = '';
  populateFilterSections(testament);
}

function onFilterSectionChange() {
  const testament = document.getElementById('filter-testament').value;
  const section   = document.getElementById('filter-section').value;
  document.getElementById('filter-book').value = '';
  populateFilterBooks(testament, section);
  // Auto-set testament if not set
  if (!testament && section) {
    const inOT = SEARCH_SECTIONS.ot.some(s => s.id === section);
    document.getElementById('filter-testament').value = inOT ? 'ot' : 'nt';
  }
}

function clearSearchFilters() {
  document.getElementById('filter-testament').value = '';
  document.getElementById('filter-section').value  = '';
  document.getElementById('filter-book').value     = '';
  const strongsInput = document.getElementById('filter-strongs');
  if (strongsInput) strongsInput.value = '';
  populateFilterSections('');
}

function getSearchScope() {
  // Returns array of book names to search, or null for all
  const book     = document.getElementById('filter-book').value;
  const section  = document.getElementById('filter-section').value;
  const testament = document.getElementById('filter-testament').value;
  if (book)     return [book];
  if (section) {
    const allSec = [...SEARCH_SECTIONS.ot, ...SEARCH_SECTIONS.nt];
    const sec = allSec.find(s => s.id === section);
    return sec ? sec.books : null;
  }
  if (testament) {
    const sections = SEARCH_SECTIONS[testament] || [];
    return sections.flatMap(s => s.books);
  }
  return null; // no filter — search all
}

function initSearchDrag() {
  const handle = document.getElementById('search-drag-handle');
  const panel  = document.getElementById('search-panel');
  if (!handle || !panel) return;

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
    const dy   = startY - e.clientY;
    const newH = Math.max(SNAP_COMPACT, Math.min(snapFull() + 20, startH + dy));
    panel.style.height = newH + 'px';
  });

  const snapTo = () => {
    dragging = false;
    const cur    = panel.getBoundingClientRect().height;
    const snaps  = [SNAP_COMPACT, snapMid(), snapFull()];
    const target = snaps.reduce((a, b) => Math.abs(b - cur) < Math.abs(a - cur) ? b : a);
    panel.style.transition = 'height 0.3s cubic-bezier(0.34,1.56,0.64,1)';
    panel.style.height = target + 'px';
    document.documentElement.style.setProperty('--search-pb', target + 'px');
  };

  handle.addEventListener('pointerup',     snapTo);
  handle.addEventListener('pointercancel', snapTo);
}

function initDictDrag() {
  const handle = document.getElementById('dict-drag-handle');
  const panel  = document.getElementById('dictionary-panel');
  if (!handle || !panel) return;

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
    const dy   = startY - e.clientY;
    const newH = Math.max(SNAP_COMPACT, Math.min(snapFull() + 20, startH + dy));
    panel.style.height = newH + 'px';
  });

  const snapTo = () => {
    dragging = false;
    const cur    = panel.getBoundingClientRect().height;
    const snaps  = [SNAP_COMPACT, snapMid(), snapFull()];
    const target = snaps.reduce((a, b) => Math.abs(b - cur) < Math.abs(a - cur) ? b : a);
    panel.style.transition = 'height 0.3s cubic-bezier(0.34,1.56,0.64,1)';
    panel.style.height = target + 'px';
  };

  handle.addEventListener('pointerup',     snapTo);
  handle.addEventListener('pointercancel', snapTo);
}

function updateStrongsFilter() {
  const row = document.getElementById('filter-strongs-row');
  if (!row) return;
  const show = STRONGS_TRANSLATIONS.has(currentTranslation);
  row.style.display = show ? 'flex' : 'none';
  if (!show) document.getElementById('filter-strongs').value = '';
}

// Initialise filter section dropdown on panel open
function openSearchPanel() {
  document.getElementById('search-panel').classList.add('visible');
  document.body.classList.add('search-open');
  populateFilterSections('');
  updateStrongsFilter();
  if (window.innerWidth <= 860) {
    const panel = document.getElementById('search-panel');
    const mid = Math.round(window.innerHeight * 0.55);
    panel.style.transition = 'none';
    panel.style.height = mid + 'px';
    document.documentElement.style.setProperty('--search-pb', mid + 'px');
  }
  setTimeout(() => document.getElementById('search-input').focus(), 80);
}

function closeSearchPanel() {
  document.getElementById('search-panel').classList.remove('visible');
  document.body.classList.remove('search-open');
  document.documentElement.style.removeProperty('--search-pb');
}

function clearSearchInput() {
  const inp = document.getElementById('search-input');
  inp.value = '';
  document.getElementById('search-clear-btn').style.display = 'none';
  document.getElementById('search-body').innerHTML = '<div class="search-placeholder">Enter a word or phrase above and press Go.</div>';
  inp.focus();
}

// Allow Enter key to trigger search — handled inline on the input element

// Escape closes search panel and grid modals
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeSearchPanel();
    closeVerseGrid();
    closeChapterGrid();
  }
}, true);

// ── Accessibility: Escape closes the topmost overlay, dropdown triggers report state ──
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const open = (id, cls) => { const el = document.getElementById(id); return !!el && el.classList.contains(cls); };
  if (open('share-modal-overlay', 'visible')) { closeShareModal(); return; }
  if (open('auth-modal-overlay', 'open')) { closeAuthModal(); return; }
  if (open('hl-picker', 'open')) { closeHlPicker(); return; }
  const menus = document.querySelectorAll('.pill-dropdown.open, .parallel-dropdown-menu.open, .parallel-dropdown-menu.visible');
  if (menus.length) {
    document.querySelectorAll('.pill-dropdown').forEach(m => m.classList.remove('open'));
    closeParallelDropdown(); closeCommentaryDropdown(); closeTranslationDropdown(); closeDictionaryDropdown();
    return;
  }
  if (open('dictionary-panel', 'visible')) { closeDictionaryPanel(); return; }
  if (open('xref-panel', 'visible')) { closeXrefPanel(); return; }
  if (open('atlas-panel', 'visible')) { closeAtlasPanel(); return; }
  if (open('hl-panel', 'visible')) { closeHighlightsPanel(); return; }
}, true);

document.addEventListener('DOMContentLoaded', () => {
  // Give every dropdown trigger aria-haspopup and keep aria-expanded in step with its menu.
  document.querySelectorAll('button[onclick*="Dropdown("]').forEach(btn => {
    const oc = btn.getAttribute('onclick') || '';
    const pill = /togglePillDropdown\(event,\s*'([^']+)'\)/.exec(oc);
    const menu = pill
      ? document.getElementById(pill[1])
      : btn.parentElement && btn.parentElement.querySelector('.pill-dropdown, .parallel-dropdown-menu');
    if (!menu) return;
    btn.setAttribute('aria-haspopup', 'true');
    const sync = () => btn.setAttribute('aria-expanded', String(menu.classList.contains('open') || menu.classList.contains('visible')));
    sync();
    new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['class'] });
  });
});

async function performSearch() {
  const query      = document.getElementById('search-input').value.trim();
  const strongsRaw = document.getElementById('filter-strongs')?.value.trim() || '';
  const strongsNum = strongsRaw.replace(/^[HGhg]/, '');
  if (!query && !strongsNum) return;

  const wholeWord = document.getElementById('search-whole-word').checked;
  const body      = document.getElementById('search-body');

  // For API-sourced translations (NKJV), search via bolls.life v2/find endpoint
  if (!LOCAL_TRANSLATIONS.has(currentTranslation)) {
    body.innerHTML = '<div class="search-loading"><div class="spinner"></div><p>Searching via bolls.life…</p></div>';
    const escaped  = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    const pattern  = wholeWord ? new RegExp(`\\b${escaped}\\b`, 'gi') : new RegExp(escaped, 'gi');
    const code     = BOLLS_CODE[currentTranslation] || currentTranslation.toUpperCase();
    // bolls match_whole=false is unreliable (e.g. "hosts" -> 0 hits), so always ask for whole-word
    // matches and apply the user's own whole-word / substring choice client-side below.
    const urlFor   = page => `https://bolls.life/v2/find/${code}?search=${encodeURIComponent(query)}&match_case=false&match_whole=true&page=${page}`;
    try {
      // Queue each page request to avoid rate limiting
      const fetchPage = page => queueBollsRequest(async () => {
        let retries = 3;
        while (retries > 0) {
          const res = await fetch(urlFor(page));
          if (res.ok) {
            return await res.json();
          } else if (res.status === 429) {
            retries--;
            if (retries > 0) {
              const waitMs = Math.pow(2, 3 - retries) * 1000;
              await new Promise(r => setTimeout(r, waitMs));
            } else {
              throw new Error('bolls.life API rate limited — please try again in a moment');
            }
          } else {
            throw new Error(`HTTP ${res.status}`);
          }
        }
      });
      // bolls.life v2/find returns { total, results: [{book, chapter, verse, text}] }, 128 per page.
      // book is a 1-based integer matching our BOOKS array order
      let rawVerses = [];
      for (let page = 1; page <= 20; page++) {
        const data  = await fetchPage(page);
        const batch = data.results || data.verses || (Array.isArray(data) ? data : []);
        rawVerses = rawVerses.concat(batch);
        if (batch.length < 128) break;
      }
      const scope     = getSearchScope();
      const results   = rawVerses
        .map(v => ({
          book:    BOOKS[parseInt(v.book) - 1] || { name: `Book ${v.book}` },
          chapter: v.chapter,
          verse:   v.verse,
          text:    stripHtml(v.text || ''),
        }))
        .filter(v => v.book && (!scope || scope.includes(v.book.name)))
        .filter(v => { pattern.lastIndex = 0; const ok = pattern.test(v.text); pattern.lastIndex = 0; return ok; });
      renderSearchResults(results, query, pattern, currentTranslation, TRANSLATIONS[currentTranslation], '');
    } catch (e) {
      console.error('Search error:', e);
      body.innerHTML = `<div class="search-no-results">Search failed: ${e.message}<br>Please check your connection and try again.</div>`;
    }
    return;
  }

  const t = currentTranslation;
  const translationLabel = TRANSLATIONS[t];

  // Validate Strong's number
  if (strongsNum && !/^\d+$/.test(strongsNum)) {
    body.innerHTML = `<div class="search-no-results">Enter a numeric Strong's number (e.g. 3056 or G3056).</div>`;
    return;
  }

  body.innerHTML = strongsNum
    ? `<div class="search-loading"><div class="spinner"></div><p>Searching Strong's #${strongsNum}…</p></div>`
    : '<div class="search-loading"><div class="spinner"></div><p>Searching…</p></div>';

  // Build word-search regex (only needed when not doing a Strong's search)
  // Phrase-friendly: any run of spaces in the query matches any whitespace run in the verse
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  const pattern = query ? (wholeWord ? new RegExp(`\\b${escaped}\\b`, 'gi') : new RegExp(escaped, 'gi')) : null;

  // Load translation if not cached
  if (!BIBLE_CACHE[t]) {
    try {
      body.innerHTML = `<div class="search-loading"><div class="spinner"></div><p>Loading ${TRANSLATIONS[t]}…</p></div>`;
      const src = sourceOf(t);
      if (!BIBLE_CACHE[src]) {
        const res = await fetch(`${src}.json`);
        if (!res.ok) throw new Error('not found');
        BIBLE_CACHE[src] = await res.json();
      }
      BIBLE_CACHE[t] = BIBLE_CACHE[src];
    } catch(e) {
      body.innerHTML = `<div class="search-no-results">Could not load translation data.</div>`;
      return;
    }
  }

  const scope      = getSearchScope();
  const results    = [];
  const data       = BIBLE_CACHE[t];
  const strongsPat = strongsNum ? new RegExp(`[a-zA-Z]${strongsNum}(?!\\d)`) : null;

  for (let bi = 0; bi < BOOKS.length; bi++) {
    const book = BOOKS[bi];
    if (scope && !scope.includes(book.name)) continue;
    const bookNum = bi + 1;
    const bookData = data[bookNum];
    if (!bookData) continue;

    for (let ch = 1; ch <= book.chapters; ch++) {
      const chapterData = bookData[ch];
      if (!chapterData) continue;

      for (const [verseNum, val] of Object.entries(chapterData)) {
        const text = (val && typeof val === 'object' && val.t !== undefined) ? val.t : val;
        if (!text) continue;
        if (strongsPat) {
          if (strongsPat.test(text)) results.push({ book, chapter: ch, verse: parseInt(verseNum), text });
        } else {
          // Strong's numbers are glued to words in stored text ("the LORD3068 of hosts6635"); strip so phrases match
          if (pattern.test(text.replace(/([a-zA-Z])\d+/g, '$1'))) results.push({ book, chapter: ch, verse: parseInt(verseNum), text });
          pattern.lastIndex = 0;
        }
      }
    }
  }

  renderSearchResults(results, strongsNum ? `Strong's #${strongsNum}` : query, pattern, t, translationLabel, strongsNum);
}

function stripStrongsNumbers(text) {
  // Strong's numbers appear as digits appended to words e.g. "days3117"
  // or as standalone numbers preceded by a space e.g. ", 4675 patience"
  return text
    .replace(/([a-zA-Z])\d+/g, '$1')  // digits glued to words
    .replace(/\s\d+\s/g, ' ')          // standalone numbers between spaces
    .replace(/,\s*\d+\s/g, ', ')       // numbers after commas
    .replace(/\s+/g, ' ')              // clean up any double spaces
    .trim();
}

function highlightMatch(text, pattern) {
  pattern.lastIndex = 0;
  return text.replace(pattern, match => `<mark>${match}</mark>`);
}

function highlightStrongsInVerse(rawText, strongsNum) {
  const targetPat = new RegExp(`([a-zA-Z][a-zA-Z',;:!?.]*)${strongsNum}(?!\\d)`, 'g');
  const otherPat  = /([a-zA-Z][a-zA-Z',;:!?."]*)(\d+)/g;
  let result = rawText.replace(targetPat, '<mark>$1</mark>');
  result = result.replace(otherPat, '$1');
  return result.replace(/\s+/g, ' ').trim();
}

function renderSearchResults(results, query, pattern, t, translationLabel, strongsNum) {
  searchResultsCache   = results;
  searchCurrentPage    = 0;
  searchContextQuery   = query;
  searchContextPattern = pattern;
  searchContextT       = t;
  searchContextLabel   = translationLabel;
  searchContextStrongs = strongsNum || '';
  renderSearchPage();
}

function renderSearchPage() {
  const body       = document.getElementById('search-body');
  const total      = searchResultsCache.length;
  const query      = searchContextQuery;
  const pattern    = searchContextPattern;
  const t          = searchContextT;
  const label      = searchContextLabel;
  const strongsNum = searchContextStrongs;

  if (total === 0) {
    body.innerHTML = `<div class="search-no-results">No results found for "<em>${query}</em>" in ${label}</div>`;
    return;
  }

  const start  = searchCurrentPage * SEARCH_PAGE_SIZE;
  const end    = Math.min(start + SEARCH_PAGE_SIZE, total);
  const page   = searchResultsCache.slice(start, end);
  const pages  = Math.ceil(total / SEARCH_PAGE_SIZE);
  const status = total === 1 ? '1 result' : `${start + 1}–${end} of ${total} results`;

  let html = `<div class="search-status">${status} in ${label}</div>`;

  if (pattern) pattern.lastIndex = 0;
  for (const r of page) {
    const ref = `${r.book.name} ${r.chapter}:${r.verse}`;
    const highlighted = strongsNum
      ? highlightStrongsInVerse(r.text, strongsNum)
      : highlightMatch(stripStrongsNumbers(r.text), pattern);
    html += `<button class="search-result" onclick="goToSearchResult('${r.book.name}',${r.chapter},${r.verse},'${t}')">
      <div class="search-result-ref">${ref}</div>
      <div class="search-result-text">${highlighted}</div>
    </button>`;
  }

  if (pages > 1) {
    html += `<div class="search-pagination">`;
    if (searchCurrentPage > 0) {
      html += `<button class="search-page-btn" onclick="goSearchPage(${searchCurrentPage - 1})">← Prev</button>`;
    } else {
      html += `<span></span>`;
    }
    html += `<span class="search-page-info">Page ${searchCurrentPage + 1} / ${pages}</span>`;
    if (searchCurrentPage < pages - 1) {
      html += `<button class="search-page-btn" onclick="goSearchPage(${searchCurrentPage + 1})">Next →</button>`;
    } else {
      html += `<span></span>`;
    }
    html += `</div>`;
  }

  body.innerHTML = html;
  body.scrollTop = 0;
}

function goSearchPage(page) {
  searchCurrentPage = page;
  renderSearchPage();
}

function goToSearchResult(bookName, chapter, verse, translation) {
  const book = BOOKS.find(b => b.name === bookName);
  if (!book) return;

  currentBook = book;
  currentChapter = chapter;
  currentTestament = book.testament;
  highlightVerse = verse;

  if (translation !== currentTranslation) {
    currentTranslation = translation;
    document.getElementById('sel-translation').value = translation;
    document.getElementById('translation-label').textContent = TRANSLATIONS[translation];
  }

  document.getElementById('btn-ot').classList.toggle('active', book.testament === 'ot');
  document.getElementById('btn-nt').classList.toggle('active', book.testament === 'nt');
  populateBookSelect();
  populateChapterSelect();
  populateVerseSelect(verse);

  renderPassage();
  savePosition();
}
parseHash();
if (!window.location.hash) restorePosition();

// Sync translation dropdown
document.getElementById('sel-translation').value = currentTranslation;
updateTranslationInfo(currentTranslation);
// Sync custom dropdown button label and selected item
const _transBtn = document.getElementById('btn-translation-text');
if (_transBtn) _transBtn.textContent = TRANSLATION_ABBR[currentTranslation] || currentTranslation.toUpperCase();
document.querySelectorAll('#translation-dropdown-menu .parallel-dropdown-item').forEach(el => {
  el.classList.toggle('selected', el.getAttribute('onclick').includes(`'${currentTranslation}'`));
});
syncFloatingBar();

// Sync testament buttons with restored/parsed position
document.getElementById('btn-ot').classList.toggle('active', currentTestament === 'ot');
document.getElementById('btn-nt').classList.toggle('active', currentTestament === 'nt');

populateBookSelect();
populateChapterSelect();
populateVerseSelect(0);

// ── Session history (state + render-time fns must precede first renderPassage call) ──
const readingHistory = [];
let historyIndex = -1;
let _histNavActive = false;

function historyPush() {
  if (_histNavActive) return;
  const entry = { bookName: currentBook.name, chapter: currentChapter };
  if (historyIndex >= 0) {
    const cur = readingHistory[historyIndex];
    if (cur.bookName === entry.bookName && cur.chapter === entry.chapter) return;
  }
  readingHistory.splice(historyIndex + 1);
  readingHistory.push(entry);
  historyIndex = readingHistory.length - 1;
}

function syncHistoryBtns() {
  const canBack    = historyIndex > 0;
  const canFwd     = historyIndex < readingHistory.length - 1;
  const backTitle  = canBack ? '← ' + readingHistory[historyIndex - 1].bookName + ' ' + readingHistory[historyIndex - 1].chapter : 'No history';
  const fwdTitle   = canFwd  ? readingHistory[historyIndex + 1].bookName + ' ' + readingHistory[historyIndex + 1].chapter + ' →' : 'No forward history';
  const backPreview = canBack ? readingHistory[historyIndex - 1].bookName + ' ' + readingHistory[historyIndex - 1].chapter : '';
  const fwdPreview  = canFwd  ? readingHistory[historyIndex + 1].bookName + ' ' + readingHistory[historyIndex + 1].chapter : '';
  ['btn-hist-back-top', 'btn-hist-back-bot'].forEach(id => {
    const b = document.getElementById(id);
    if (!b) return;
    b.disabled = !canBack;
    b.title = backTitle;
    b.dataset.preview = backPreview;
  });
  ['btn-hist-fwd-top', 'btn-hist-fwd-bot'].forEach(id => {
    const b = document.getElementById(id);
    if (!b) return;
    b.disabled = !canFwd;
    b.title = fwdTitle;
    b.dataset.preview = fwdPreview;
  });
}

function showHistPreview(btnId) {
  const btn     = document.getElementById(btnId);
  const preview = document.getElementById('hist-preview');
  if (!btn || !preview || btn.disabled || !btn.dataset.preview) return;
  const rect = btn.getBoundingClientRect();
  preview.textContent  = btn.dataset.preview;
  preview.style.left   = (rect.left + rect.width / 2) + 'px';
  preview.style.bottom = (window.innerHeight - rect.top + 10) + 'px';
  preview.classList.add('visible');
}

function hideHistPreview() {
  const preview = document.getElementById('hist-preview');
  if (preview) preview.classList.remove('visible');
}

renderPassage();

// ── Floating Passage Bar ──
function updateFloatingBar() {
  const topNav = document.getElementById('top-nav');
  const bar    = document.getElementById('floating-passage');
  const bar2   = document.getElementById('floating-passage-2');
  const bar3   = document.getElementById('floating-passage-3');
  if (!topNav || !bar) return;
  const rect = topNav.getBoundingClientRect();
  const show = rect.bottom < 0;
  bar.classList.toggle('visible', show);
  if (bar2) bar2.classList.toggle('visible', show);
  if (bar3) bar3.classList.toggle('visible', show && commentaryMode);
}

function syncFloatingBar() {
  const ref   = `${currentBook.name} ${currentChapter}`;
  const abbr1 = TRANSLATION_ABBR[currentTranslation] || currentTranslation.toUpperCase();
  document.getElementById('floating-passage').innerHTML =
    `<span class="floating-passage-ref">${ref}</span><span class="floating-passage-abbr">${abbr1}</span>`;

  let abbr2 = '';
  if (parallelMode) {
    abbr2 = TRANSLATION_ABBR[parallelTranslation] || parallelTranslation.toUpperCase();
  } else if (interlinearMode) {
    abbr2 = currentBook.testament === 'nt' ? 'GK INTER.' : 'HEB INTER.';
  }
  document.getElementById('floating-passage-2').innerHTML =
    `<span class="floating-passage-ref">${ref}</span><span class="floating-passage-abbr">${abbr2}</span>`;

  // Pill 3 — commentary
  const pill3 = document.getElementById('floating-passage-3');
  if (pill3) {
    const abbr3 = commentaryMode && currentCommentary ? (COMMENTARY_INFO[currentCommentary]?.abbr || '') : '';
    pill3.innerHTML = `<span class="floating-passage-ref">${ref}</span><span class="floating-passage-abbr">${abbr3}</span>`;
  }
}

// ── Fix 7: Rotation prompt ────────────────────────────────────────────────────
function checkRotationPrompt() {
  const isMobile = window.innerWidth <= 768 || ('ontouchstart' in window);
  const isPortrait = window.innerHeight > window.innerWidth;
  const splitActive = parallelMode || interlinearMode || commentaryMode;
  const prompt = document.getElementById('rotate-prompt');
  if (prompt) {
    prompt.classList.toggle('visible', isMobile && isPortrait && splitActive);
  }
}

window.addEventListener('orientationchange', () => {
  setTimeout(checkRotationPrompt, 300);
}, { passive: true });

window.addEventListener('scroll', updateFloatingBar, { passive: true });


(function () {
  const btn = document.getElementById('scroll-top-btn');
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 320);
  }, { passive: true });
  window.scrollToTop = function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
})();


// Re-populate book select with abbreviations on resize
// Only when the abbreviation breakpoint flips: tablets fire resize on every
// scroll (browser toolbar collapse) and rebuilding the list resets its scroll.
let _bookResizeTimer;
let _bookAbbrState = window.innerWidth <= 540;
window.addEventListener('resize', () => {
  clearTimeout(_bookResizeTimer);
  _bookResizeTimer = setTimeout(() => {
    const now = window.innerWidth <= 540;
    if (now === _bookAbbrState) return;
    _bookAbbrState = now;
    populateBookSelect();
  }, 150);
});
// ── Hamburger ──
const hamburger = document.getElementById('hamburger');
const navLinks = document.querySelector('.nav-links');
hamburger.addEventListener('click', () => {
  hamburger.classList.toggle('open');
  navLinks.classList.toggle('open');
});
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    hamburger.classList.remove('open');
    navLinks.classList.remove('open');
  });
});

const LOGO_B64 = "data:image/jpeg;base64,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pt98Q7OLP2RRKf8Aa4rm7/x3qF2CIh5H+61cp70lAF6fWNQus+ddSOPc1SLMxyTk0lFABS9+nFKiM52qNxPYVdi0XUbgYitJGz0wKAKPGevFJ+ldJbeCtUuMb4mi/wB4VsW3w3uODNdxkemDQBwfHY0uCegP4V6jb/D6xQAT4f6HFacPgzRoMFYDn3NAHjoikPIR/wAqkS0nkPyRSZ/3TXt0Wi2EOQkA59qti3hXAEMYx/sigDxCLQ7+YErA2B61aj8KavIm8W/y+ua9n8qMdI1H4UuxR0UD8KAPHk8Ea467ltlx/vVPF4D1kn95CF+jV62BjoKWgDyj/hANUz9wfnR/wgGqf3B+deriloA8n/4QDVP7g/Oj/hANU/uD869YooA8n/4QHVP7g/Oqp8C67k4tlx/vV7FTce9AHjUng3WYzhrcZ/3qrSeG9Tjba0B4r27aD2FIY0J5RfyoA8Ik0y7izugfj0FQGCYcmJx/wE1755MXOYk/75FRS2FtNjfCnHoooA8FMbgcqR+FNxx1xXtk3hjS5+Ht+OvBrPm8CaQ5JSIqT6tQB5Jxnmk9u1ekXHw5RwfInRPrk1j3Xw91C3GUmWX/AHVoA5AdelHati48Marb5zZysB/EBWdNZXNvnzYmX6igCvU0VzNA2Y5GU+1Q/pS/jQBs2nijVLVgftUjqP4Sa6Sz+I0ows9suP72a4HFFAHsNl410m7wpm2yemK3orqCZQ0cqHPuK8BUkHIJBq1bajdWkgeOZsjpkmgD3rr0pPrXldh49v4MC5PmKOwFdZp3jjTrzAkPkHvvNAHU0tVre+tbxc28yyD/AGTVmgAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooASkzQSBk5xWTqPiPTtODCadd4GQvrQBr5qrc6ja2iFpZkGO2ea861Xx/dXBKWamED+IHrXJ3eoXV8+65mZznvQB6Nqnj+1gJSzBdx/eHFcbqXi3UdRJ/emIHshxWF196P0oAfLLJKd0jlz6k1H0FLj2p0cUkjhUUkntigBlL1rdsPCWqXrA/ZmWM/xV1Vh8O40CtcS7vVSKAPOkjdxhEZj7Cr9noWoXhwkDA/7SkV63aeGtKs8GO1UN61qqiIoCqAPpQB5hZfD7UJSDclFU+jc10Nn8PrCAh5JJGbuDyK7CloAzbbQdNt1AW0iJHcrzV6O3hi/wBXEq49BUlAoAWiiigAooooAKMUUUAFFFFABRRRQAUUUUAFFFFABRiiigAooooAKKKKACiiigAooooARlDDDDI96qy6bZTfftom+q1bpKAOfvfCGmXgI8sR5/uDFc9e/DpBn7HIzHtvNeg0negDx688F6tZglkRh/snNYctlcwMRJBIuO5U176QD1GarXNha3a7Z4lcUAeCkYOO9H1r1u+8DaZcj9xEsLeorl9R+H93b5a2YzegAoA4v86XpyOtXbvSb6xJFzAyGqRBHUUAW7bU7y0IMVxIoHYNXVaZ8QLqHEVyisg/i6muJ9cGjIoA9p03xXp2oKNku099/FbKSpIMowYeoOa+f1LKcgn1ra07xTqVgQq3DGMfw0Ae05orjdI8e2l2At2BAw4ye9dXbXkF3GJIXDoRwQaAJ6BScHvSigBaKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiikNABnFGaQsqjJIH1rC1nxTY6UhVpA0v8ACo5FAG4zhBliAPU1g6t4tsNMUgOJX9EOcV5/q3jLUNRZhGxhT0Q9a5xnaRizkljyTQB02r+Nb7UN0cbeXEemBg1zck0sxzJIzH3OaZSfrQACl/zzUkNvLOwWONmJ6YFdRpPga9vArXO6OIn7w60AcmAWO0DJ9q1bDw7qN+4CwOoP8TLxXpuneD9MsAA0SzMP4mFb0caQoEjUKo7CgDhNN+HiLta+fd/uGussdCsLBAkUCnHdgCa0+tB4FACKipwqgD2p2KSloATFLiiigBMUtFFACYpaKKACiiigAooooAKKKKACiiigBDRnmg9aazKgLMwA9TQA7OaM1xPiD4i6bpO6OBxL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GGB4BNdXmgB1FIKWgAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKTOaAFpppc1Xu7yGygaWd1RR6nFAEk00cETSSMFRRkk1xEnxGshrwtB/wAe4JBkzwa5Lxn44l1KdrWxcrbjgkcE1yelaTd6veLFbozEnlscCgD6PgnjuYUliYMrDORUoHNY/hvS5NI0iK2klaRxySxzWwKAFooooAKKKKACikNNZwilmIAHU0ARXl1HZW0k8rAIgyc14T418Zz65dvBA5W1U44P3q2fiN4y+1ytptnIfLU/MV7+orzQDLAdc0AGcnoafHDLIDsQtjrgV6N4J+HzahHHf6gpWE8qvc/UV6lB4e0q3jCLYwYxjOwZNAHzIQQcEUg6da+jdS8F6PqMZU2yRZ7xqAa818RfDG7sVeaw/eQjnBOTQB58rMp3KxVh6V2vhT4gXejOsN0zS24/h9K42e3ltpfLmjZG7hhioqAPpzR9esdbt1ltZlYkZKg8itWvmLRtdvdEu0mtpSADyueDXt/hPxta6/bhHdY7leGU8An2oA66im9TkUooAWiiigAooooAKKKKACikpCQAT2FAGL4o1RNM0qQlsPICq/WvGZZGmlaVzlmOSa6bxtq/2/U2hjfMMfTnvXK9OnegAruPAGkGe6a9lXMajA+tcda2z3dykEYyzHiva9D09NO0yKFBglQW+tAGmMilpO9LQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABWdrOnpqWmy27qDkZFaNJQB4Fe2stneSQSqVZT0quPTvXoHj7RD5v9oRL977+OwFef8AfNAHR+ENY/szU1RmxFIfmr2CNxJGrjowyK+fVYq24cYr1nwTrf8AaGni3lbM0f8AKgDrKKTPFAOaAFoooNABRSZozigBaKTNZOt+ILLQ7ZpbiVQ3ZM8mgDSmnjt42kkYKo6k15l4u+JMcW+10pwzDgyKelcl4p8eX2uSNDE5jts8AcHFccck5JyT3oAnvL2e9uGmnkLuxySar+1KBzxyTXV+F/A9/rs6u6NHbjklhjI9qAMHTNKvNVult7WJnY9cdhXsPhP4d2umqlzfoJJ+oBH3a6jQ/Ddhodqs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11a0W4tZFdSMnB6VezQAtNwaXNGKAK93aQ31u8E6B0YYwa8S8deCJNGme8s0LWzHJAH3a91xVe9tIb62e3nQMjDGDQB8sdO1WLC8lsLyO4hcqVIORW/418NN4f1ZgozC/IbHHNcvQB9J+Fdcj13SIrgEeZjDAVuivHPhJqbpe3No7ZQgBB6V7GKAFoooNACCiiqWqX6adYyXDkYUZx60Acz44177HbfY4W/et1we1eXHLZJ6mruq6hJqN9JPI2ck7fpVL+dACDB716L4B0TarX86YfonHUVx2g6W2raikIUlARv+le1WdqlnZx28YAWMbRQBOOlLSCloAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACopY1mieNxlWGDUtJQB434r0VtK1Niq4hc/Jiue5H417X4k0VNYsGXaPNUfIfSvGrq3e1uHicfMpIoALa4e1uEkjYqynORXs3hzWY9W02OQEeYBhhXimf1rd8L622kaipdsROQH+lAHs1FRW86XMCTIcq4yKlxmgDJ8R6OutaTNbEkNtO36186arps2lX8ltMpXYcfWvqKuE8e+Df7bhW4s4wblSBgd+eaAPDER5GCRqWY9ABXoHhP4cz6k6XN/lLcc7ehJrsPCnw6tdLC3N8oln6gEfdrvFRUUKoAA6UAVNO0y00y3WG2iVABgkDk1cNLRigAFLSClzQAhpO1L1rP1fVrbR7GS5uXCqooANW1a20iye4uHChRkDPJrwnxV4yvNfunCuyW6nCqDjI96i8V+LLrxFeNlitup+RM8fWua7+poAX370+GGS4lCRIWc9gM1Y03TLnVbxLa1jLyOcCva/CHgG10aNLi6QSXPXkfdoA4vw18M7jUlE+oExxNzgHDV31t8OtFtogm0v7sK67aBwAAKMe9AHmniP4YWs0DT6czLKoztPAryS+sZrC7e2nUq6nB4r6m7c15J8WdHhhNvfRKA8hO/HegDh/C2uz6JqsTxuRGWAcZ4xX0Xp95Hf2UVzEcrIuRXyx1HSvcfhXqj32jyQMxIt8KB6UAegUUUUAFFGaKACiiigBD1pCAVweR70tGKAOT8R+BrDWkZ0URTdtoxk15Jrnha/0S4KSxM69mUEivofGagurOC8haKeMOh6g0AfO2la/f6PMrW8z4U/cJ4r1zwd4zPiBvs0sREwGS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dSmtpQQwY19QkA1wfjrwQmtRG8tFAuF5PvQB4cpKMGBwRyK9M8F/EQWFutjqTExLwshP3a87vdPutPmaK5heMqcfMMZqtkUAfStt4q0a7QNFeo1Mv/F2jWEJeS8QHHA9a+cUuJ4+ElZR7GkknlkX95I7emTmgDtPGnjmXXnNrbEpbD0P3hXEd/60n8619F8O32s3aRQQPsJ5cjigDR8DaG+s67CChMKH52xwK+hooxFEkY6KoFYPhfwzb+HrBY0UGYgb2966GgAooooAKKKKACiiigAooooA8z+K2jveW9vcxJuaMEcD1rzzT/BWuaiwKWbiP+9X0VLFHKuJI1cejDNCRJEMRoqj0AxQB5v4N+Ht5omqpqMt1tIUqU29c16XnGOKPaloAUUUgpaAENFBooAKT61Xnv7W2BMs8aY7FsVzmpeOtPs8pHukfsV5FAHV5x1rPv8AW7HTh/pE6o3YHvXmepeNtRvsorBIz02jBrnJbiadiZZXf/eOaAO/1b4hAZjsoyf+mgNcXqGt32ouWuJ2fPas/wClL27UAGT1PJo59KTk8dzWnp+g3+oOqxQuFP8AERxQBmjnoOav6fo95qThbaFmHciu80jwBDDtkvjucc/KeK7G2sre0QLDEigdwOaAOM0XwDFFtlvmEncxkdK7W2tYbWIRwxhVHYVL3oHNADqKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAxRRRQA3k1m6hoen36t59uhcjG7HIrSoxQB5vqvw+ljJexYyZ52njFcheaXd2L7J4mB+ma93HNQT2dvcoVliU/hQB4HgjPHPpSdPrXq2qeA7G6y9qPKkPcmuN1LwZqViTsjacDugoA5unKzIdysQRTpreWBtsqlG9DUftQBsWXifU7IrtuXZB/CTXU2HxFbhbqFVHds5rz8ZpO9AHtFn4t0m9wEuPm9CK2UnikUFJFI+teAB2X7rkfQ1ctdWvrM7obhgfc5oA93zkUleUWfj3U4sCdw6DsFrobP4iWsuEmgdW7sTxQB23NGax7XxPpVyM/a41b+6TWlDeW9xjyplYn0oAnopOM+9KKAFooooAKKKKADFGKKKAMnVfDumauD9qtkd8YDEciuKv/hJZTEvDduh7KF4r0o0daAPI/8AhUJ/5+n/ACp0fwg3OA926r64r1rvSCgDg9M+F2l2TK07/acdQ612Njplpp0QjtIEiX0UVbpaAE706kpaACiiigAooooAKDRQaAEoyaKKAE70d6R2VBljgetUptY0+3/1t3Ev1NAF+krmb3xtpttkxsJsdkNc9efEV3yLWFo/TdzQB6MzAdWA+pqpdarZ2a7pplA9jmvJbvxdq15kSTDaewGKx5LiaViWldvXLGgD1DUPH2nwA/ZmEp9xiuW1Hx3f3YIhHkD1U1yfek4zQBaudRurw5uJ3cn1NVaXn1o74xQAY4yKM461es9Gv71h5FtIynuBXWaZ8PZpAJLqQBT1QjmgDhljeQgKpJJ7Ct/TfCGp35DeTtjPU5r0zTvDWm6cq+VCCwHVua1gir91Qo9qAOV0nwNY2QDXGJ2x0YdK6iC2ht4xHCgRR2FSUCgBaMUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABijFFFACYpcUUUAGKQqCMHpS0UAZ13omnXaES20eT/Ft5rltS+H1tIC1pI4Y9icCu5NIKAPG9Q8Ianp4y0e5f9nk1iyW00RxJC6/Va9+IB6gVSu9Isb5SLiBXFAHhGO1HevVr7wBp9wD9mxD+Ga5u/wDh/eW4Jt5DP7AUAccaK0rnQNStMma2ZQKzmjZThkIPegBFJVsqcH1FWo9TvojmO6lX6NVU8ckUmfegDet/FmqW+398z4P8TVsW/wARr9TtlgiwO/NcSeaXrQB6Xb/ES2OPPQj/AHVrTg8daRPgK7g+4ryHp0o/SgD3CHxFp02dsyjHqauLf2jAYuYj/wADFeCbmHRj+dOSaVDuRmB+tAHvguYG6TRn/gQp4ljI4dT+NeEx6rexA7J2FWU8SatEm0XbYoA9uB3dDml6CvF18X66i7UvGA+lTReNdaTO+6Z6APYhS15D/wAJ1q3/AD2aj/hOdW/57tQB67RXkX/Cc6t/z3aj/hOdW/57NQB67RmvIW8casR/r2FVz4y10k4vmA+lAHsu9QeWA/GmmeIHBkUH614s/inWJDlrts1C+vajI+5rlie9AHthvLcDmeIf8CFQS6vZRHBuIz9GFeHyXtxIDumY5PrUO9z/ABtj60AezTeLtLhGWlJ7cVnT/EHS1yIy5I9VryncSOpo59cUAegXPxHcA/Z4UP8AvCsi68eancj7qR/7pNcr070v4UAaVxr+p3BybuUD0DVRluJpj+8lZvqaj7+lHT3oAOhooA9M1PDZXNwwEULMTQBBSV0Nn4P1W6I3W7Ih/iro7P4cgYaa6z6rtoA89VSxwoJPsKuWmkXt5IEjt3yehKnFes2fhHSbTDfZlLj+KtqOCKJQsaAAe1AHmmnfD66lKteHYh67TzXWaf4N02wwSnnH/poM10f0o6UAQw2sFv8ALDEiD/ZGKnxSe9LQAmKXFFFACYpaKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAMUmKWigBMUYpaKAExRilooAjeCKT78at9RmqN1oVhdDD26D/dUCtKigDkrvwBpcwLJ5gf/AHuKxLr4cTEH7PMg/wB416RSH1oA8fuPBep24PAfH90Vky6NqETHdaTcd9pr3X+VI0aONrKCKAPAntZ4xh4nX6ioun9a92m0ewnI8y2RvwqlN4V0eQcWUSk9wKAPFaXpzXrU/gTTpc7Pkz6DpVCb4bWrtuS8kXjoFoA8zo616BJ8OCuSly7HtkCqr/D27CEoxZvQmgDie9HFdafAGq7eEGf96oD4D1wHi3Q/8DoA5qiul/4QTXf+fdP++6hk8G6zG2GgH/fVAHP9aK3f+ER1f/ngPzqdPA+uOuRbr/31QBzdKK6X/hBNd/54L/33UkXgLWWJ8yJVHs1AHLUmeDXYx/D/AFEuA4wvqDVqP4dTFsPIQPUUAcKP1pK9Gi+GsLLl72RT7CrsPw9sYwu6Zmx1yOtAHlnU+1OWNnPyqT9K9hg8GaVFjfAjgeoq9H4d0iL7ljEv4UAeMJp94/3LaQ/Rau23hrUro4+zun+8pr2aOztoSNkSrjpgVP8ApQB5Xa/D7UJsF5Y1Udj1ratfh3bAr9pkJHfa1d1xRQBg2ng/S7TGyMtj+9zWvHp9rEAEt4xj0WrNFACKoUYAAFLRRQAhGaMUtFACYoxS0UAJiloooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigApDS0UAJRS0UAJijFLRQAmKMUtFACUnfNOooASilooASk2g8kD8qdRQA3Yv90flSgYpaKAExR05paKAGjPelpaKAExRilooATHpRS0UAJijFLRQAlFLRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAYX9tXP9yL8j/jR/bVz/ci/I/41nUUAaP9tXP9yL8j/jR/bVz/AHIvyP8AjWdRQBo/21c/3IvyP+NH9tXP9yL8j/jWdRQBo/21c/3IvyP+NH9tXP8Aci/I/wCNZ1FAGj/bVz/ci/I/40f21c/3IvyP+NZ1FAGj/bVz/ci/I/40f21c/wByL8j/AI1nUUAaP9tXP9yL8j/jR/bVz/ci/I/41nUUAaP9tXP9yL8j/jR/bVz/AHIvyP8AjWdRQBo/21c/3IvyP+NH9tXP9yL8j/jWdRQBo/21c/3IvyP+NH9tXP8Aci/I/wCNZ1FAGj/bVz/ci/I/40f21c/3IvyP+NZ1FAGj/bVz/ci/I/40f21c/wByL8j/AI1nUUAaP9tXP9yL8j/jR/bVz/ci/I/41nUUAaP9tXP9yL8j/jR/bVz/AHIvyP8AjWdRQBo/21c/3IvyP+NH9tXP9yL8j/jWdRQBo/21c/3IvyP+NH9tXP8Aci/I/wCNZ1FAGj/bVz/ci/I/40f21c/3IvyP+NZ1FAGj/bVz/ci/I/40f21c/wByL8j/AI1nUUAaP9tXP9yL8j/jR/bVz/ci/I/41nUUAaP9tXP9yL8j/jR/bVz/AHIvyP8AjWdRQBo/21c/3IvyP+NH9tXP9yL8j/jWdRQBo/21c/3IvyP+NH9tXP8Aci/I/wCNZ1FAGj/bVz/ci/I/40f21c/3IvyP+NZ1FAGj/bVz/ci/I/40f21c/wByL8j/AI1nUUAaP9tXP9yL8j/jR/bVz/ci/I/41nUUAaP9tXP9yL8j/jR/bVz/AHIvyP8AjWdRQBo/21c/3IvyP+NH9tXP9yL8j/jWdRQBo/21c/3IvyP+NH9tXP8Aci/I/wCNZ1FAGj/bVz/ci/I/40f21c/3IvyP+NZ1FAGj/bVz/ci/I/40f21c/wByL8j/AI1nUUAaP9tXP9yL8j/jR/bVz/ci/I/41nUUAaP9tXP9yL8j/jR/bVz/AHIvyP8AjWdRQBo/21c/3IvyP+NH9tXP9yL8j/jWdRQBo/21c/3IvyP+NH9tXP8Aci/I/wCNZ1FAGj/bVz/ci/I/40f21c/3IvyP+NZ1FAGj/bVz/ci/I/40f21c/wByL8j/AI1nUUAaP9tXP9yL8j/jR/bVz/ci/I/41nUUAaP9tXP9yL8j/jR/bVz/AHIvyP8AjWdRQBo/21c/3IvyP+NH9tXP9yL8j/jWdRQBo/21c/3IvyP+NH9tXP8Aci/I/wCNZ1FAGj/bVz/ci/I/40f21c/3IvyP+NZ1FAGj/bVz/ci/I/40f21c/wByL8j/AI1nUUAaP9tXP9yL8j/jR/bVz/ci/I/41nUUAaP9tXP9yL8j/jR/bVz/AHIvyP8AjWdRQBo/21c/3IvyP+NH9tXP9yL8j/jWdRQBo/21c/3IvyP+NH9tXP8Aci/I/wCNZ1FAGj/bVz/ci/I/40f21c/3IvyP+NZ1FAGj/bVz/ci/I/40f21c/wByL8j/AI1nUUAaP9tXP9yL8j/jR/bVz/ci/I/41nUUAaP9tXP9yL8j/jR/bVz/AHIvyP8AjWdRQBo/21c/3IvyP+NH9tXP9yL8j/jWdRQBo/21c/3IvyP+NH9tXP8Aci/I/wCNZ1FAGj/bVz/ci/I/40f21c/3IvyP+NZ1FAGj/bVz/ci/I/40f21c/wByL8j/AI1nUUAaP9tXP9yL8j/jR/bVz/ci/I/41nUUAaP9tXP9yL8j/jR/bVz/AHIvyP8AjWdRQBo/21c/3IvyP+NH9tXP9yL8j/jWdRQBo/21c/3IvyP+NH9tXP8Aci/I/wCNZ1FAGj/bVz/ci/I/40f21c/3IvyP+NZ1FAGj/bVz/ci/I/40f21c/wByL8j/AI1nUUAaP9tXP9yL8j/jR/bVz/ci/I/41nUUAaP9tXP9yL8j/jR/bVz/AHIvyP8AjWdRQBo/21c/3IvyP+NH9tXP9yL8j/jWdRQBo/21c/3IvyP+NH9tXP8Aci/I/wCNZ1FAGj/bVz/ci/I/40f21c/3IvyP+NZ1FAGj/bVz/ci/I/40f21c/wByL8j/AI1nUUAaP9tXP9yL8j/jR/bVz/ci/I/41nUUAaP9tXP9yL8j/jR/bVz/AHIvyP8AjWdRQBo/21c/3IvyP+NH9tXP9yL8j/jWdRQB/9k=";
