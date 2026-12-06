# EVE PLAYER v5.00 — Foundation

This is the first structural foundation for the v5.00 rebuild. It is **not** a complete music player and does not yet implement YouTube or NicoNico playback.

## What is included
- ES module-based application entry point
- App state, event bus, and lifecycle foundation
- Storage service and read-only v4.26 legacy-data inspection
- v4.26 legacy storage-key map based on the inspected source
- Data candidate validation (no automatic migration or deletion)
- Provider interfaces and provider registry
- Playback manager skeleton (manual queue priority only)
- Existing 279-track `songs.json` copied without editing
- App-scoped Service Worker cache cleanup

## Important safety guarantees
- The migration inspection only reads legacy localStorage keys.
- It does not overwrite, delete, or migrate user data.
- The YouTube and NicoNico adapters deliberately report that they are not implemented.
- This foundation must not replace the deployed v4.26 site yet.

## Run locally
Because ES modules and fetch are used, serve this folder over HTTP (not `file://`). For example, use any local static HTTP server. Then open the served address in a modern browser.

## Current status
- Static JavaScript syntax validation: expected to pass with modern Node.js.
- Browser runtime validation: not performed in this package build.
- YouTube/NicoNico playback: not implemented.
- v4.26 migration: inspection only; conversion and rollback are not implemented.

## Repository upload
Upload the *contents* of `EVE_PLAYER_v5.00_foundation/` to a separate GitHub repository or a separate branch. Do not overwrite the v4.26 production repository yet.
