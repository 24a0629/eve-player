# Storage architecture / cross-tab consistency audit — Foundation 40

**Position:** Phase 0 / source inspection + design comparison. No browser multi-tab experiment, no real quota experiment, and no production storage change.  
**Baseline:** Foundation 39.  
**Scope:** localStorage usage, current Store boundaries, cross-tab coordination, IndexedDB transaction semantics, backup/restore boundaries, and browser storage lifecycle.

## 1. Executive result

Foundation 40 finds that the next storage design decision is broader than choosing a storage API. EVE PLAYER needs an explicit consistency model: who owns each data set, how concurrent tabs are coordinated, what constitutes a committed save, and how a user can export and restore a verified backup.

**No storage backend is selected in this Foundation.** IndexedDB is the strongest candidate for transactional user data, but adopting it would require asynchronous Store APIs, a migration plan, schema/version management, backup/restore UX, and real-browser acceptance. A hybrid model remains plausible: small, non-critical preferences may stay in localStorage while collections, queues, history and migration state move behind one repository boundary.

## 2. Current source observations

| Area | Current evidence | Risk / implication |
|---|---|---|
| Storage service | `assets/js/data/storage.js` wraps localStorage read/write/remove/snapshot/restoreSnapshot | It is a thin key-value wrapper, not a transaction manager; `restoreSnapshot` can itself fail part-way |
| Preferences | `PreferencesStore` stores `eve_player_v5_preferences` in localStorage | Small settings are a reasonable Web Storage use case, but writes can still throw and are synchronous |
| Collections | `CollectionStore` stores favorites and playlists in one JSON value | Single-key replacement avoids a multi-key partial write for that value, but separate tabs can hold stale in-memory copies |
| Saved queues | `SavedQueueStore` stores queues in another JSON value | Same stale-snapshot / lost-update risk; not transactionally coupled to collections |
| Migration | Migration writes backup, user payload and schema marker as separate localStorage keys | No atomic multi-key commit; Foundation 39 already documented interrupted-write and rollback gaps |
| User data read | `readMigratedUserData()` reads payload without requiring a matching schema marker | Commit-state contract is incomplete (Foundation 39 finding) |
| Cross-tab | Source inspection found no application use of `storage`, `BroadcastChannel` or `navigator.locks` | No explicit stale-state notification or writer coordination in current app source |
| Export/restore | Collection-level export/import exists; full application backup/restore is not established | Per-store export is not a complete portable backup of all app state |

### Cross-tab stale write scenario

1. Tab A and Tab B both load the same collection JSON into memory.
2. Tab A adds a favorite and writes its updated JSON.
3. Tab B, still holding the old snapshot, adds a playlist and writes its JSON.
4. Tab B's write can overwrite Tab A's favorite because its payload was based on stale state.

This is a source-derived risk scenario, not a claim that a browser race was executed. The same class of issue applies to saved queues and preferences where each tab caches data in memory.

## 3. Storage option comparison

| Option | Strengths | Limits / costs | EVE PLAYER assessment |
|---|---|---|---|
| localStorage | Simple string key/value API; synchronous; easy legacy compatibility | Main-thread blocking; string serialization; no multi-key transaction; small quota; stale read-modify-write across tabs | Keep only for small, low-coupling preferences if a hybrid design is chosen; not ideal as the main user-data database |
| IndexedDB | Asynchronous structured data; object stores and indexes; read/write transactions can cover multiple stores; schema upgrade mechanism | Async API changes ripple through current synchronous Stores; transaction lifetime rules; abort/quota/I/O still possible; browser testing required | Leading candidate for transactional user data, subject to migration and API-boundary design |
| Hybrid | Keeps tiny settings simple while moving larger/coupled records into transactions | Two persistence systems and cross-system consistency; cannot make one atomic transaction span localStorage and IndexedDB | Plausible only with clear ownership and no critical cross-backend commit dependency |
| Cache API / Service Worker cache | Suitable for request/response assets and offline shell | Not a user-data database; cache eviction/lifecycle differs; should not hold playlists/settings as the source of truth | Continue to treat as app asset cache, not user-data storage |

## 4. Cross-tab coordination is a separate concern

- The `storage` event notifies other same-origin browsing contexts about localStorage changes; it does not fire in the document that performed the write. It is a notification mechanism, not a lock or transaction.
- `BroadcastChannel` can distribute application-defined messages between same-origin contexts. It has no built-in conflict-resolution semantics; the app must define message versions, identity and handling.
- Web Locks can serialize named critical sections across same-origin tabs/workers where supported. It does not replace database transactions, and fallback behavior must be designed for unsupported environments.
- A revision number / updated-at field alone does not prevent lost updates. A compare-before-write check can detect some conflicts, but without an atomic compare-and-swap boundary it is not a complete concurrency guarantee.

**Candidate direction:** database transactions for durable writes; optional Web Locks for multi-step workflows such as migration/export; BroadcastChannel or storage events for UI refresh notifications; conflict detection using monotonically increasing revisions or record versions. The exact combination remains undecided.

## 5. Transaction and commit rules required later

1. A save is successful only after the selected backend confirms commit (for IndexedDB, observe transaction `complete`, not merely an individual request's `success`).
2. Treat transaction `abort`/`error`, quota failure, access denial and connection/version errors as explicit outcomes.
3. Keep transactions short. Do not await unrelated network work while an IndexedDB transaction is expected to remain active; transaction lifetime is tied to the event loop/request activity.
4. Scope a transaction to the object stores that must change together. Do not put unrelated settings into every write transaction.
5. A migration must have a single authoritative commit contract. Payload and schema/version marker must be checked together on read; an incomplete state must route to recovery, not be silently accepted as normal data.
6. Do not claim one atomic transaction across localStorage and IndexedDB. A backend transition needs a staged protocol: durable source snapshot/export, target write and verification, explicit commit marker, then a separately gated legacy-retention/cleanup policy.

## 6. Backup / restore architecture requirements

A future full backup should be a versioned, documented portable format with:

- manifest: format name, format version, app version, export timestamp, data sections, per-section record counts;
- complete user-owned data coverage, not only favorites/playlists;
- schema validation and size/record limits before import;
- explicit import mode: preview, replace, or merge (merge semantics must be defined per entity);
- duplicate-ID, missing-track, unknown-field and unsupported-version reporting;
- integrity check (for example a cryptographic digest over canonicalized payload bytes) where the implementation can calculate and verify it consistently;
- restore preview, pre-restore safety snapshot, commit result, and post-restore verification;
- no fabricated history timestamps or inferred metadata;
- a clear statement that browser-local backup is not an off-device backup unless the user exports the file elsewhere.

Migration snapshot, full-app backup, and ordinary application persistence are three different responsibilities and must not be conflated.

## 7. Browser storage lifecycle notes

- Browser storage is generally best-effort unless persistent storage is granted. `navigator.storage.persist()` is a request, not a guarantee; the app must report the actual boolean result and still support export.
- `navigator.storage.estimate()` returns approximate usage/quota values. It can inform warnings but cannot guarantee the next write will fit.
- Quota exhaustion can fail writes in localStorage and IndexedDB. Never delete user data automatically to make room for a backup or migration.
- Browser/site data clearing remains a user/browser-controlled destructive action. A PWA install or Service Worker does not make user data immune to clearing.

## 8. Proposed ownership boundary for a later architecture decision

| Data domain | Candidate owner | Notes |
|---|---|---|
| Small appearance / playback preferences | Preferences repository; localStorage or IndexedDB | Keep settings writes isolated and validated |
| Favorites / playlists / folders / notes | User-data repository backed by IndexedDB candidate | Related collection mutations may need a shared transaction |
| Saved queues / playback queue snapshots | User-data repository | Preserve order and unresolved IDs; decide whether queue state is durable or session-only |
| History / statistics | User-data repository | Define retention and transaction batching; do not invent missing legacy timestamps |
| Migration state / schema metadata | Dedicated migration coordinator + database metadata | Explicit states, migration ID, source fingerprint and commit marker |
| Full backup / restore | Backup service over repository export/import | Versioned portable file; validate before mutating live data |
| Static catalog / icons / shell assets | packaged JSON + Service Worker Cache | Not user-owned records; cache is rebuildable |

## 9. Decisions and non-decisions

**Adopt as requirements:** one repository boundary for user-owned data; explicit commit result; conflict handling; complete backup/restore; storage lifecycle warnings; no silent destructive cleanup.

**Do not decide yet:** IndexedDB vs hybrid final choice; Dexie vs native IndexedDB; object-store schema; record-level vs whole-document model; Web Locks fallback; backup file container/extension; encryption; cloud sync.

No product code or runtime persistence behavior changed in Foundation 40.

## 10. References checked 2026-12-07

- [MDN — Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API): localStorage/sessionStorage are synchronous; large operations can block the main thread.
- [MDN — Using IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB): object-store transactions, transaction lifetime, request errors, abort and completion.
- [MDN — IDBTransaction complete event](https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/complete_event): `complete` fires after a transaction successfully commits.
- [W3C — Indexed Database API 3.0](https://www.w3.org/TR/IndexedDB/): transaction atomicity and abort processing.
- [MDN — storage event](https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event): cross-document localStorage notification behavior; not fired in the writer document.
- [MDN — Broadcast Channel API](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API): cross-context messaging; message semantics are application-defined.
- [MDN — Web Locks API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API): named locks coordinate same-origin tabs/workers.
- [MDN — Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria): best-effort vs persistent storage and quota/eviction behavior.
- [MDN — StorageManager.estimate()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/estimate): usage/quota values are approximate.
- [MDN — StorageManager.persist()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist): persistent storage request may be denied.

## 11. Verification boundary

- Source inspection only for current app storage and cross-tab API usage.
- No actual two-tab race, browser quota exhaustion, browser storage eviction, IndexedDB transaction test, PWA install test, or restore rehearsal was run.
- Node tests in this Foundation verify audit-document coverage and build metadata, not browser API behavior.
- Phase 0 remains open.
