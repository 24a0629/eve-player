# User-added track and legacy library audit — Foundation 44

**Position:** Phase 0 / static source and fixture audit.  
**Baseline:** Foundation 43.  
**Checked:** 2026-12-07.  
**Implementation status:** Audit only. No product catalog, persistence, migration, playback, import/export or UI behavior changed.

## 1. Executive finding

The v4.26 `eve_player_v2_tracks` value is not merely a copy of the built-in 279-track catalog. It stores the entire active `songs` array, which can contain user-added YouTube and NicoNico entries. The v4.26 `addTrack()` path appends a user-created record and calls `save()`, which writes the full array back to `eve_player_v2_tracks`.

The current v5.00 startup loads `data/songs.json` into `Catalog` and does not merge `user_data.tracks` into it. The migration candidate preserves legacy `tracks` as raw data, but this is preservation only, not an active runtime restoration path. The v5 UI currently has no equivalent URL/ID add-track form. Therefore user-added legacy tracks may remain in the migration payload while being absent from the active v5 library.

## 2. v4.26 source evidence

Source inspected: `EVE_PLAYER_v4.26/assets/js/app.js` from the Foundation 32 v4.26 archive.

| Behavior | Source evidence | Consequence |
|---|---|---|
| Library persistence | `save()` writes `JSON.stringify(songs)` to `eve_player_v2_tracks` | The key stores the complete active library array, not a custom-only list |
| Add YouTube track | `extractYouTubeId()` accepts an 11-character ID, `youtu.be`, and YouTube watch/embed/shorts/live URLs | User can add a YouTube video reference |
| Add NicoNico track | `extractNiconicoId()` accepts `sm`/`so` IDs and supported NicoNico watch URLs | User can add a NicoNico video reference |
| Added record shape | `{id, title, category:"追加", platform}` with a generic title | Legacy custom entries may lack artist, description, createdAt and canonical source URL |
| Startup reconstruction | When saved tracks exist, v4.26 uses `savedTracks` and appends new built-in NicoNico records not already present (unless migration marker says otherwise) | The saved array can include old built-ins plus custom tracks; it is not safe to treat every record as user-owned |
| Deduplication | Startup deduplicates by `platform:id` after supported-ID filtering | Identity is provider-scoped in the old runtime, not just raw ID |

### Identity and provenance limitations

- v4.26 records do not contain an explicit `origin: built-in | user-added` field.
- `category:"追加"` and the generic title are clues for the known `addTrack()` path, not a reliable provenance contract for every historical record.
- Platform can be stored on the record or inferred from `sm`/`so` ID prefixes. A future converter must validate platform and ID together.
- The old `tracks` array can include built-in entries whose metadata differs from the packaged record. An ID match identifies the catalog identity, but does not automatically prove all other fields are disposable.
- The original add operation does not record a trustworthy creation timestamp. A converter must not invent one.

## 3. Current v5.00 behavior

| Area | Observed behavior | Classification |
|---|---|---|
| Migration inspection | Accepts `tracks` as an array or `{songs:[...]}`; validates that each record has a non-empty string ID and no duplicate raw ID | Structural validation only; provider-specific URL/ID, title, platform and size rules are incomplete |
| Migration candidate | Copies the legacy `tracks` value into `user_data.tracks` | Raw preservation |
| Runtime Catalog | `loadLibrary()` reads packaged `data/songs.json`; `new Catalog(state.library.tracks)` receives that packaged array | No legacy custom-track merge |
| User-data normalizer | Normalizes favorites and playlists against the current Catalog; it does not normalize `raw.tracks` into playable entries | No custom-track restoration |
| UI | No v5 URL/ID add-track form or custom-track management path was found in the current `index.html`/`app.js` | Feature not currently exposed |

**Critical distinction:** a legacy custom track can be present in `eve_player_v5_user_data.tracks` and still be absent from the active Catalog, search results, favorites resolution and playback-ready library.

## 4. Classification proposal for a future converter

This is a design proposal, not an implemented converter.

1. Preserve the entire original legacy `tracks` payload in a compatibility archive until conversion is accepted and independently restorable.
2. Compare each legacy entry against the packaged catalog using a normalized composite identity `(provider, id)`, not title text or raw ID alone.
3. Treat a matching identity as a reference to a packaged track. Preserve any meaningful legacy metadata differences in the conversion report/archive until field-level precedence is approved.
4. Treat a valid, non-matching supported provider/ID pair as a **candidate** user-added track, not automatically trusted runtime data.
5. Reject or quarantine malformed IDs, unknown providers, duplicate identities, unsupported record shapes and over-limit payloads; never silently discard them.
6. Do not fabricate `addedAt`, artist, title provenance, source URL or provider availability. If legacy v4.26 generated a placeholder title, record that it is legacy placeholder metadata.
7. Restore only after v5 has an explicit user-track schema, provider-specific validation, CRUD UI, backup section, missing/unavailable reporting and playback acceptance tests.

## 5. Proposed future user-track record contract

Candidate fields to evaluate in the assigned feature phase:

| Field | Purpose | Legacy availability |
|---|---|---|
| `id` | Provider video identifier | Yes |
| `provider` | Explicit `youtube` or `niconico` | Usually yes; may need safe inference |
| `title` | Display title | Yes, sometimes generic placeholder |
| `category` | Library grouping | Yes (`追加` for v4.26 add flow) |
| `origin` | Built-in vs user-added provenance | No; infer only during conversion, then persist explicitly |
| `sourceUrl` | Canonical source reference | No; can be derived from validated provider + ID, but should not be claimed as original input |
| `addedAt` | User-added timestamp | No; leave unknown |
| `availability` | Runtime/provider availability result | No; must be checked at runtime and can change |

Use `(provider, id)` as the stable identity candidate. A raw video ID alone should not be used as the only uniqueness key when multiple providers exist.

## 6. Backup and restore implications

- Future full backup should have an explicit `userTracks` section once v5 supports the feature.
- Do not copy the 279 packaged records into `userTracks`; identify the app/catalog release separately.
- Keep unresolved or unavailable user-track references in backup and restore reports rather than deleting them.
- A restored user-track record does not guarantee that the remote video remains public, embeddable, or playable.
- A collection/playlist may refer to both packaged and user-added tracks; the resolver must report unresolved IDs without silently shrinking the playlist.
- The current Foundation 43 proposal's `userTracks` row remains conditional on first-class v5 support; Foundation 44 clarifies the legacy source and conversion requirements but does not freeze a final schema.

## 7. Cross-domain reference: MusicBee

MusicBee documentation describes multiple playlist export formats (including M3U/M3U8) and options for relative file paths. This is useful as a portability example, but EVE PLAYER references remote video IDs rather than local filesystem paths. Therefore the transferable lesson is to preserve stable references and clearly state what metadata/relationships an export format can and cannot carry; M3U path semantics are not directly adopted.

- [MusicBee Wiki — Library Preferences](https://musicbee.fandom.com/wiki/Library_Preferences)
- [MusicBee Wiki — Playlists](https://musicbee.fandom.com/wiki/Playlists)

## 8. Phase 0 acceptance checklist

- [x] Inspect v4.26 `save()` and prove that the full `songs` array is persisted to `eve_player_v2_tracks`.
- [x] Inspect the actual v4.26 add-track path and record YouTube/NicoNico ID formats and record shape.
- [x] Inspect v4.26 startup merge/deduplication behavior for saved tracks and newly added NicoNico catalog records.
- [x] Compare v5 migration preservation with active Catalog construction and user-data normalization.
- [x] Record provenance, identity, metadata and timestamp limitations.
- [x] Add static tests for the source-derived findings and current v5 non-restoration boundary.
- [ ] Decide whether v5 retains user-added remote video tracks as a supported feature or intentionally retires it (product scope decision).
- [ ] Approve a versioned `userTracks` schema and provider-specific validation.
- [ ] Implement conversion/backup/restore in the assigned feature and data phases.
- [ ] Test malformed/duplicate/unknown-provider records, missing remote videos, unavailable embeds and restore rollback in browser profiles.
- [ ] Rehearse with a user-provided copy of actual v4.26 local storage; no real user data was available in this audit.

## 9. Verification boundary

This Foundation is based on static inspection of the Foundation 32 v4.26 archive and Foundation 43 v5.00 source, plus synthetic test assertions. No real browser profile, actual user localStorage, live YouTube/NicoNico availability, or playback of migrated custom tracks was tested. Product behavior is unchanged. Phase 0 remains open.
