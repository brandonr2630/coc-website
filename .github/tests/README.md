# Checks

Run on every pull request by `.github/workflows/checks.yml`. This folder is under `.github/`, so it is never deployed.

| Command (from this folder) | What it does | Time |
|---|---|---|
| `npm run static` | Inline scripts parse; no undefined names or duplicate functions across the page's scripts; every `onclick`-style handler calls something that exists; tracked JSON parses; precached files and the editor bundle exist; with `BASE_REF=origin/master`, the service-worker version is bumped when deployed files change | seconds |
| `npx playwright test` | Smoke tests in Chromium against the site served from the repo root | ~15 s |
| `npm test` | Both | |

First time: `npm ci && npx playwright install chromium`.

**No real Supabase.** `fake-supabase.js` stands in for the church project (anonymous sign-in, sessions, the `highlights` table with per-user rows), so tests never create users or rows in production. `supabase-js` and `docx` are served from the pinned npm copies (same bytes as the CDN files the site loads; the SRI hash still checks). Fonts, bolls.life and helloao are blocked, so tests use KJV.

**Adding a test:** put a `*.spec.js` in `specs/`, import `{ test, expect }` from `../fixtures.js`, and use the `reader` fixture (the reader open at John 3 KJV, signed in anonymously). Uncaught page errors fail the test automatically. Write a test for each bug you fix, the way `highlights are never served from the worker cache` guards the session 36 bug.
