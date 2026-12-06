# EVE PLAYER v5.00 — Foundation 4

Foundation 4 adds the first usable library and NEXT UP interface on top of the v5 modular foundation.

## Included
- 279-track JSON library (source data retained from v4.26)
- Search by title, category, or track ID
- Add tracks to NEXT UP, remove individual entries, and clear the queue
- Responsive dark UI
- Catalog and queue unit tests
- Read-only legacy-data detection remains in place

## Not yet included
- Actual YouTube or NicoNico playback; both provider adapters are still explicit placeholders
- Full playback-engine integration, shuffle/repeat UI, playlists, and complete v4.26 data migration
- Browser runtime verification

## Run locally
Serve this folder through a local HTTP server (ES modules and fetch require HTTP); do not open `index.html` as a `file://` URL.

```bash
python -m http.server 8000
```
Then open `http://localhost:8000`.

Run unit tests with Node.js:

```bash
node --test tests/*.test.mjs tests/library/*.test.mjs
```

Do not overwrite the live v4.26 deployment with this foundation build.
