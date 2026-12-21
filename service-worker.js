// COC Bible Reader — Service Worker
//
// Only requests on the ALLOW-LIST are handled; everything else goes to the network untouched
// (so a new outside service can never be cached by accident, as Supabase once was).
//
//   Pages, *.html, service-worker.js, atlas.js → network first (4 s), cache fallback   [CACHE]
//   App files: icons, manifest, the Tiptap bundle    → cache first                      [CACHE]
//   Data: *.json, *.webp, /plates/…                    → cache first, re-checked at most
//                                                        daily with ETag/Last-Modified   [DATA_CACHE]
//   Pinned CDN libraries (exact versions)            → cache first, never re-checked   [DATA_CACHE]
//
// CACHE is versioned and replaced on every bump. DATA_CACHE survives bumps, so offline readers
// keep their translations after an update; changed data files are picked up by the daily check.

const CACHE = 'coc-bible-v87';
const DATA_CACHE = 'coc-bible-data-v1';   // bump only if the data cache's format changes
const META_URL = '/__sw-checked__';      // in DATA_CACHE: { url: last check time }

// The page itself must cache or install fails; the rest are best-effort so one
// missing asset (e.g. a 404 after a partial deploy) cannot block the worker.
const REQUIRED = [
  '/bible-reader.html',
  // The reader's own styles and scripts. ?v= is the cache version (kept in step by bump-sw.sh),
  // so each release gets new URLs and the host's ~15-day browser caching can't serve old files.
  '/css/reader.css?v=87',
  '/js/reader.js?v=87',
  '/js/study.js?v=87',
];

const SHELL = [
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
  '/favicon.ico',
  '/favicon-32x32.png',
  '/favicon-16x16.png',
  '/tiptap-3.35.3.min.js', // notes editor (loaded on first open of Notes)
];

// Same-site files that must not go through the worker: the big commentary JSONs (9-31 MB).
// Streaming them into Cache Storage fails on phones (dropped connection or storage quota) and
// surfaces as a bare "Failed to fetch"; the browser's HTTP cache handles them fine.
const SAME_ORIGIN_BYPASS = /\/(adam-clarke|matthew-henry|jamieson-fausset-brown)\.json$/;

// Cross-origin files that may be cached: exact, versioned library builds only
const CDN_ALLOW = [
  /^https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2\.118\.0\//,
  /^https:\/\/cdn\.jsdelivr\.net\/npm\/docx@8\.5\.0\//,
];

const DAY = 24 * 3600 * 1000;
const RECHECK_WITH_VALIDATORS = DAY;          // ETag / Last-Modified: a 304 costs a few hundred bytes
const RECHECK_WITHOUT_VALIDATORS = 7 * DAY;   // no validators: the check is a full download

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.all([
        cache.addAll(REQUIRED),
        Promise.allSettled(SHELL.map(url => cache.add(url))),
      ]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const data = await caches.open(DATA_CACHE);
    for (const key of keys) {
      if (key === CACHE || key === DATA_CACHE) continue;
      // Older versions kept data in the versioned cache: move it across instead of losing it
      if (key.startsWith('coc-bible-v')) {
        const old = await caches.open(key);
        for (const req of await old.keys()) {
          if (classify(new URL(req.url), req) === 'data' && !(await data.match(req))) {
            const res = await old.match(req);
            if (res) await data.put(req, res).catch(() => {});
          }
        }
      }
      await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

// Which strategy a request gets; null = not handled by the worker
function classify(url, request) {
  if (request.method !== 'GET') return null;
  if (url.origin !== self.location.origin) return CDN_ALLOW.some(re => re.test(url.href)) ? 'library' : null;
  if (url.pathname.startsWith('/.') || url.pathname === META_URL) return null;
  if (SAME_ORIGIN_BYPASS.test(url.pathname)) return null;
  if (request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname === '/'
      || url.pathname === '/service-worker.js' || url.pathname === '/atlas.js') return 'page';
  if (/\.(json|webp)$/.test(url.pathname) || url.pathname.startsWith('/plates/')) return 'data';
  return 'app';
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const kind = classify(new URL(request.url), request);
  if (!kind) return;                       // not on the allow-list: browser default
  if (kind === 'page') event.respondWith(networkFirst(request));
  else if (kind === 'data') event.respondWith(dataFirst(request, event));
  else if (kind === 'library') event.respondWith(cacheFirst(request, DATA_CACHE, false));
  else event.respondWith(cacheFirst(request, CACHE, true));
});

// ── Pages: network first so a deploy shows up on the next load, cache when offline or slow ──
const NETWORK_FIRST_TIMEOUT_MS = 4000;

function networkFirst(request) {
  const fromNetwork = fetch(request, { cache: 'no-cache' }).then(response => {
    if (response.ok) {
      const clone = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, clone));
    }
    return response;
  });
  fromNetwork.catch(() => {}); // a late failure after the timeout has already won is not an error
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), NETWORK_FIRST_TIMEOUT_MS));
  return Promise.race([fromNetwork, timeout]).catch(() =>
    caches.match(request).then(cached => {
      if (cached) return cached;
      if (request.mode === 'navigate') return caches.match('/bible-reader.html');
      return fromNetwork; // nothing cached: wait for the network after all
    })
  );
}

// ── App files and pinned libraries: cache first ──
async function cacheFirst(request, cacheName, revalidate) {
  const cached = await caches.match(request);
  if (cached) return cached;
  // no-cache = revalidate: the host's max-age (~15 days) must not feed stale files into a fresh cache.
  // Pinned library URLs never change, so they need no revalidation.
  const response = await fetch(request, revalidate ? { cache: 'no-cache' } : undefined);
  if (response.ok) {
    const clone = response.clone();
    caches.open(cacheName).then(cache => cache.put(request, clone));
  }
  return response;
}

// ── Data: cache first; re-checked in the background when due ──
async function dataFirst(request, event) {
  const cache = await caches.open(DATA_CACHE);
  const cached = await cache.match(request);
  if (cached) {
    event.waitUntil(recheckIfDue(cache, request, cached));
    return cached;
  }
  const response = await fetch(request, { cache: 'no-cache' });
  if (response.ok) {
    await cache.put(request, response.clone());
    await markChecked(cache, request.url);
  }
  return response;
}

async function readMeta(cache) {
  const res = await cache.match(META_URL);
  try { return res ? await res.json() : {}; } catch (e) { return {}; }
}

let metaWrite = Promise.resolve();   // serialise read-modify-write of the meta entry
function markChecked(cache, url) {
  metaWrite = metaWrite.then(async () => {
    const meta = await readMeta(cache);
    meta[url] = Date.now();
    await cache.put(META_URL, new Response(JSON.stringify(meta), { headers: { 'content-type': 'application/json' } }));
  }).catch(() => {});
  return metaWrite;
}

async function recheckIfDue(cache, request, cached) {
  try {
    const etag = cached.headers.get('etag');
    const modified = cached.headers.get('last-modified');
    const meta = await readMeta(cache);
    const due = (etag || modified) ? RECHECK_WITH_VALIDATORS : RECHECK_WITHOUT_VALIDATORS;
    if (meta[request.url] && Date.now() - meta[request.url] < due) return;
    const headers = {};
    if (etag) headers['If-None-Match'] = etag;
    if (modified) headers['If-Modified-Since'] = modified;
    const response = await fetch(request.url, { headers, cache: 'no-store' });
    if (response.status === 304) return markChecked(cache, request.url);
    if (response.ok) {
      await cache.put(request, response);   // used from the next load
      return markChecked(cache, request.url);
    }
  } catch (e) { /* offline or failed: try again next time */ }
}
