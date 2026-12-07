# Foundation 41 — Backup format and restore-process audit

**調査日:** 2026-12-07  
**対象:** v4.26 backup export/import、Foundation 40のv5.00 collection export/import  
**Phase:** 0（現状調査・設計要件の整理のみ）

## 1. Executive summary

The current v5.00 UI's "バックアップ出力/読込" is a **collection-only backup**, not a full application backup. It serializes the `CollectionStore` payload (`version`, `favorites`, `playlists`) and replaces that store on import. It does not include the full v4.26 backup scope or all v5 user-owned data domains.

The v4.26 implementation has a broader logical backup with 17 data fields and a 2 MiB import-file limit, but its restore writes multiple Local Storage keys sequentially. The source snapshot used for the automated contract fixture is `EVE_PLAYER_v4.26/assets/js/app.js` with SHA-256 `2a5aa946d5c322a6ebed5341b5676b619cfe709f9d076bfe5ff413e80248aeb3` (fixture: `tests/fixtures/v426-backup-contract.json`). It does not create a pre-restore snapshot or provide an atomic multi-key rollback. It is a useful coverage reference, not a safe restore design to copy unchanged.

**No product code or runtime behavior changed in Foundation 41.** Findings below are source-derived; no browser restore rehearsal was run.

## 2. Source evidence: current v5.00

### Export

- `index.html` exposes `#export-collections` and `#import-collections` only; no full-app backup controls are present.
- `assets/js/app.js` calls `collections.exportData()` and creates a JSON Blob named `eve-player-collections.json`.
- `CollectionStore.exportData()` serializes only `this.data`.
- The current payload shape is `{ version: 1, favorites: [...], playlists: [...] }`.
- It has no app identity, full-backup format identifier, exported timestamp, app version, per-section schema version, section inventory, record counts, or integrity metadata.
- The export handler calls `URL.revokeObjectURL(url)` immediately after `a.click()`. This is a timing/compatibility risk to verify in browsers, not proof that downloads currently fail. MDN recommends releasing object URLs when they are no longer needed.

### Import

- The file input accepts `.json` / `application/json`; the handler reads the selected file with `file.text()` and passes its text to `CollectionStore.importData()`.
- No file-size limit is checked before reading/parsing. The File API exposes `File.size`, so a future importer can reject oversized files before reading their contents.
- `importData()` parses JSON and checks `version === 1`, `favorites` and `playlists` arrays, collection count limits, playlist shape, duplicate playlist IDs, and track-ID array limits.
- It constructs a new `{version, favorites, playlists}` object and assigns it to `this.data` before saving. On a synchronous storage-write exception, it restores the previous in-memory object and rethrows.
- Import is **replace**, not merge: existing favorites/playlists are replaced by the incoming arrays. There is no preview, user-visible pre-restore snapshot, explicit replace/merge choice, or post-write read-back verification.
- Unknown fields are not retained in the reconstructed object. Missing track IDs are preserved as IDs in collections, but no import report currently summarizes them.
- The importer does not enforce a complete top-level envelope identifying the file as an EVE PLAYER full backup. It is specifically a collection payload format.

## 3. Source evidence: v4.26

The v4.26 `exportBackup()` payload contains 17 fields:

`tracks`, `history`, `theme`, `favorites`, `playlists`, `folders`, `playlistSortMode`, `queue`, `savedQueues`, `settings`, `playback`, `notes`, `statistics`, `dailyPick`, `radio`, `smartRules`, `ambient`.

The envelope contains `app: "EVE PLAYER"`, `formatVersion: 1`, `exportedAt`, and `data`. The importer rejects files larger than 2 MiB before parsing and performs field-shape checks before asking for replacement confirmation.

However, after confirmation, the importer writes each mapped Local Storage key in sequence. There is no complete pre-restore snapshot, no single transaction spanning those keys, and no compensating rollback if a later write fails. A mid-restore failure can therefore leave a partially restored profile. The broad catch reports a generic import failure but does not report which keys committed. The exporter uses an object URL and revokes it immediately after clicking, which also deserves browser verification.

The export is a logical data export assembled from current keys and fallback values, not a byte-for-byte browser profile image. Missing keys can be represented by defaults or null according to the export code.

## 4. Coverage comparison

| Capability | v4.26 | Foundation 40 v5.00 |
|---|---|---|
| App/format identity | Yes | No full-backup envelope |
| Exported timestamp | Yes | No |
| Full legacy 17-field scope | Yes | No |
| Favorites / playlists | Yes | Yes |
| Saved queues | Yes | Separate store, not in collection export |
| Preferences / theme | Yes | Separate preferences store, not in collection export |
| History / statistics | Yes | Not in collection export |
| Notes / folders / radio / smart rules / ambient | Yes | Not in collection export |
| File size cap before read | 2 MiB | Not found |
| Structural validation | Yes, field checks | Yes, collection-specific checks |
| Preview before mutation | No | No |
| Pre-restore safety snapshot | No | No |
| Atomic multi-domain commit | No | Not applicable to collection-only single-key import |
| Read-back verification | No | No |
| Restore report | Generic success/failure | Generic collection success/failure |

This comparison is about source implementation, not a judgment that every v4.26 feature must be restored in v5.00. Each data domain still needs an explicit keep/redesign/defer decision.

## 5. Required backup format properties

A future full-backup format should be explicitly versioned and portable. Proposed envelope (illustrative, not an implemented schema):

```json
{
  "app": "EVE PLAYER",
  "format": "eve-player-full-backup",
  "formatVersion": 1,
  "appVersion": "5.00",
  "exportedAt": "ISO-8601 timestamp",
  "manifest": {
    "sections": ["collections", "preferences", "savedQueues"],
    "recordCounts": {"collections.playlists": 0}
  },
  "data": {
    "collections": {},
    "preferences": {},
    "savedQueues": []
  }
}
```

Requirements:

1. The format name/version and each independently versioned section must be explicit. App version and data-format version are different concepts.
2. The manifest must enumerate included sections and counts. An omitted section must not be silently treated as an empty section.
3. Export must report whether every intended section was read successfully. A partial export must be marked incomplete and must not be labelled a full backup.
4. The file must be documented as a user-exported local file. Browser-local persistence alone is not an off-device backup.
5. A backup file should remain readable by future versions through explicit version converters; unsupported newer formats must be rejected without mutation.
6. Keep static catalog assets separate from user-owned data unless user-added tracks are supported. For user-added tracks, include the data needed to restore them and report provider IDs that are no longer available.
7. Preserve missing references and ordering rather than silently dropping them. Never invent unavailable timestamps or metadata.
8. Unknown fields should be reported. Whether they are preserved for forward compatibility or rejected must be a deliberate format rule, not accidental object spreading.

## 6. Required restore workflow

1. **Select:** accept one user-selected file; inspect filename only for display, not as proof of content.
2. **Preflight:** reject files over a documented byte limit before reading; then read and parse as untrusted data. MIME type and extension are hints, not proof.
3. **Validate envelope:** verify app identity, format identifier, supported format version, section list, required metadata and structural limits.
4. **Validate sections:** schema-check every nested record, IDs, string lengths, array sizes, numeric ranges, duplicate IDs, and cross-section references. Do not merge arbitrary imported objects into live objects.
5. **Preview:** show counts for additions/replacements, missing track references, unknown fields, unsupported sections, and any information that cannot be restored.
6. **Choose semantics:** offer a clearly defined replace operation and, only where meaningful, merge. Merge behavior must specify ID collisions, ordering, duplicates, and deletion semantics per section.
7. **Safety snapshot:** create a complete pre-restore snapshot in the chosen persistence backend and verify it is durably stored before touching live records. Do not overwrite the last known-good snapshot without a retention policy.
8. **Commit:** prefer one IndexedDB read-write transaction covering all stores that must change together. Do not claim atomicity across localStorage and IndexedDB. If a staged cross-backend process is unavoidable, use explicit pending/committed states and recovery logic.
9. **Verify:** read back the committed sections, compare counts/IDs and any supported digest, and record the actual outcome. A successful individual request is not equivalent to a successful transaction commit.
10. **Report:** show completed, skipped, missing-reference, and failed counts. Keep the pre-restore snapshot available until the user intentionally removes it or a documented retention policy expires it.
11. **Recover:** after a crash or failed verification, detect pending restore state on next launch and offer a deterministic recovery path. Never silently load a partially imported profile as complete.

## 7. Integrity and security notes

- A SHA-256 digest can detect accidental corruption when the expected digest is trusted and calculated over a precisely defined byte representation. `SubtleCrypto.digest()` is asynchronous, requires a secure context, and reads the full input into memory; it does not provide streaming input.
- A plain digest stored beside the payload does **not** authenticate the file: someone who edits the payload can also recalculate the digest. It is an integrity check, not a signature or encryption.
- JSON parsing does not execute JSON as JavaScript, but imported structures are still untrusted input. Validate against allow-listed schemas and avoid blindly merging arbitrary keys into application objects.
- Enforce size, record-count, nesting and string-length limits before expensive processing. Avoid relying on file extension or MIME type alone.
- Encryption/password protection, signature format and cloud backup are intentionally undecided; they require separate threat-model and UX decisions.

## 8. Decisions and non-decisions

**Adopt as requirements:** distinguish collection export from full backup; identify the format/version; preflight and validate before mutation; preview; create a verified safety snapshot; define replace/merge; commit atomically where the backend allows; verify after commit; retain recoverability and report partial outcomes honestly.

**Do not decide yet:** final section inventory; exact byte/record limits; JSON vs another container; checksum inclusion/canonicalization; encryption; merge semantics per data domain; backup retention count; IndexedDB/Dexie choice; cloud sync.

**Phase routing:** backup service, data-domain inventory, restore coordinator, atomic commit and migration integration are Phase 1 candidates. Browser download/file-picker UX and accessibility are Phase 3/6 acceptance candidates. User data semantics and unsupported feature decisions must be settled before the final section inventory is frozen.

## 9. References checked 2026-12-07

- [MDN — File API](https://developer.mozilla.org/ja/docs/Web/API/File_API): user-selected files, `File.size`, `File.type`, asynchronous file reading.
- [MDN — Using files from web applications](https://developer.mozilla.org/ja/docs/Web/API/File_API/Using_files_from_web_applications): file input, object URLs, explicit release with `URL.revokeObjectURL()` when no longer needed.
- [MDN — SubtleCrypto.digest()](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest): SHA-256 digest, secure-context requirement, full-input memory behavior, no streaming input.
- [OWASP — File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html): validate untrusted file metadata/content and impose size limits. EVE PLAYER's import is local JSON, not a server upload; only the general untrusted-input principles are relevant.

## 10. Verification boundary

- v4.26 and v5.00 export/import paths were inspected from source.
- Static Node tests check source/document consistency and known scope boundaries.
- No browser file picker, download timing, large-file memory behavior, import preview, restore failure, crash recovery, or real user-data restore was executed.
- Phase 0 remains open.
