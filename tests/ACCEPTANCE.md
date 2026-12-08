# Foundation 6 acceptance checklist
- [x] YouTube provider exposes current time, duration, seek, volume
- [x] Playback manager exposes timeline and volume delegation
- [x] Shuffle toggle and repeat OFF/ALL/ONE controls added
- [x] YouTube timeline updates while playing
- [ ] Browser runtime test on development PC
- [ ] Confirm YouTube autoplay / embed restrictions
- [ ] Confirm seeking and volume against real videos
- [ ] NicoNico provider integration and runtime verification
- [ ] Full v4.26 data migration


## Foundation 18 manual browser checks
- Confirm a YouTube track displays its thumbnail; unavailable thumbnails show the abstract fallback.
- Confirm NicoNico/other IDs use the fallback artwork.
- Test play/pause, next, stop, shuffle, repeat, seek and volume at desktop and mobile widths.
- Confirm long titles wrap without overlapping the controls.
- Confirm keyboard focus is visible on every playback control.


## Foundation 30 collection interoperability checks
- [ ] Add one favorite track to NEXT UP; confirm order and queue persistence.
- [ ] Add all favorites to NEXT UP and confirm legacy favorites can be reused without modifying legacy source data.
- [ ] Create a playlist from favorites and confirm track order is retained.
- [ ] Add an individual favorite to an existing playlist; confirm duplicates are skipped.
- [ ] Select multiple playlist tracks and add them to favorites; confirm duplicate favorites are skipped.
- [ ] Save selected playlist tracks as a saved queue; confirm selected order and unresolved IDs are retained.
- [ ] Add available saved-queue tracks to favorites; confirm unresolved IDs remain in the saved queue.
- [ ] Simulate browser storage quota/write failure and confirm favorite/saved-queue data remains unchanged.
- [ ] Repeat collection operations at desktop and mobile viewport widths.


## Foundation 31 — Phase 0 audit（第1段階のみ。Phase 0全体の完了条件ではない）
- [x] Compare v4.26 and v5.00 catalog counts, category counts, IDs, titles, and categories.
- [x] Confirm all 19 v4.26 Local Storage keys are listed in the migration map.
- [x] Validate the actual v4.26 shapes for array and object storage values.
- [x] Confirm all legacy keys are included in the pre-migration backup snapshot.
- [x] Confirm successful migration preserves every original v4.26 key.
- [x] Confirm malformed legacy data is reported without source mutation.
- [x] Document legacy features not yet implemented or imported in v5.00.

**Scope note:** These checked items record only the initial Foundation 31 audit. They do not satisfy the complete Phase 0 exit criteria; see `docs/PHASE0_AUDIT.md`.
- [ ] Use a copied export of the user's real v4.26 Local Storage data for end-to-end migration rehearsal (Phase 6).
- [ ] Verify restoration from the migration backup in a browser (Phase 6).
- [ ] Complete YouTube/NicoNico playback and PC/mobile browser acceptance (Phase 6).


## Foundation 32 — Phase 0総合再監査（静的確認）

- [ ] `docs/V426_FEATURE_INVENTORY.md`でv4.26の画面・機能・function一覧を確認する。
- [ ] `docs/V426_DATA_SCHEMA.md`で19個のLocal Storageキーと17個のバックアップ項目を確認する。
- [ ] `docs/FOUNDATION_HISTORY_AUDIT.md`でFoundationアーカイブの欠落/番号の不確実性を確認する。
- [ ] `docs/REFERENCE_RESEARCH.md`で参考資料と応用候補を確認する。
- [ ] Phase 0が未完了であり、Foundation 32の時点でもPhase 0を継続していたことを確認する。
- [ ] 機能の削除・改変・統合・再設計は担当Phaseで実施する原則を確認する。
- [ ] このチェックリストは静的資料の確認であり、ブラウザE2E合格を意味しない。


## Foundation 33 — v5.00 internal audit (static checks)
- [x] Inventory all 22 JavaScript modules and document responsibilities.
- [x] Compare 67 unique HTML IDs against 61 distinct app ID selectors; zero missing references.
- [x] Record provider capabilities, persistence owners/keys, Service Worker cache behavior, and automated-test scope.
- [x] Record implementation findings for later assigned work without changing application behavior.
- [x] Verify every local Service Worker app-shell path exists.
- [ ] Browser E2E test on the user's development PC.
- [ ] Verify actual YouTube playback and volume behavior in browser.
- [ ] Verify deployed Service Worker update, offline behavior, and rollback scope.
- [ ] Verify user's copied v4.26 localStorage data in an isolated migration rehearsal.


## Foundation 34 static audit checks

- [x] v4.26主要機能とv5.00ソースの対応表を追加
- [x] 旧バックアップ17項目を個別に追跡
- [x] データ保持と意味的な機能移行を区別
- [x] ローカルデータ可搬性の外部参考資料を追加
- [ ] v4.26 HTMLの全操作要素とイベントの対応を完了
- [x] v5主要UIと動的操作をイベント→Store→永続化/画面更新まで静的追跡（Foundation 35）
- [ ] 全バックアップ項目の損失/復旧マッピングを定義
- [ ] ブラウザ実機・Provider・PWA・実ユーザーデータ移行の受入


## Foundation 35 — UI interaction trace
- [x] Compare 67 HTML IDs against 61 unique app ID selectors; no missing references.
- [x] Trace primary player, library, queue, collections, preferences, migration, and history controls to their handlers and state/persistence targets.
- [x] Trace dynamically generated library, queue, saved-queue, playlist, and layout-customizer controls.
- [x] Record known static risks and assign them to later implementation phases.
- [ ] Verify volume before first playback and after provider initialization in a real browser.
- [ ] Trigger a YouTube asynchronous player error and confirm status/message consistency.
- [ ] Exercise collection export/import in desktop and mobile browsers.
- [ ] Verify prompt/confirm workflows with keyboard and assistive technology.
- [ ] Confirm interval cleanup after app teardown/reinitialization (once lifecycle support exists).


## Foundation 36 — v4.26 operation parity audit
- [x] Extract static v4.26 interactive controls and compare them with v5 by semantic operation, not DOM ID equality.
- [x] Trace the v4.26 saved-queue button and discover its missing event binding despite the function definition.
- [x] Distinguish template-generated Ambient Mixer IDs from controls with no event binding.
- [x] Record differences in playback options, sleep timer, saved-queue operations, library input/filtering, playlist metadata/folders, notes, Smart Playlists, Radio, Ambient Mixer, player presentation and full-app backup.
- [x] Review WAI-ARIA slider keyboard/touch guidance, Pointer Events and File API guidance as future acceptance criteria.
- [ ] Decide which legacy features should be retained, redesigned, deferred or retired (responsible feature phases).
- [ ] Verify drag/touch alternatives, range inputs, keyboard access and file import in desktop/mobile browsers and assistive technology.
- [ ] Verify actual provider playback and complete backup/restore using isolated test data.


## Foundation 37 — legacy data field audit
- [x] Compare actual v4.26 settings field names/locations with `PreferencesStore.importLegacy()`.
- [x] Reproduce that actual v4.26 `volumeLevel`, `repeatMode` and `shuffleEnabled` are preserved but not applied by the current importer.
- [x] Compare old/new history, statistics, queue and saved-queue record shapes.
- [x] Record nullable `tracks`/`playback`/`dailyPick`/`ambient` scanner behavior as an edge case and distinguish it from normal key-removal behavior.
- [x] Document all 17 backup data fields and the 19-key migration snapshot boundary.
- [ ] Implement approved field converters in their assigned phase.
- [ ] Test conversion, missing IDs, duplicates, data loss preview, rollback and restore with synthetic full-size fixtures.
- [ ] Rehearse using a user-provided copy of actual v4.26 Local Storage data in an isolated browser profile (Phase 6).
- [ ] Verify user-visible restore from migration snapshot and full backup/restore in desktop/mobile browsers.


## Foundation 38 — data reconciliation audit
- [x] Compare all 279 built-in catalog records across v4.26 and v5.00; confirm full object equality.
- [x] Confirm v4.26 saved `tracks` can represent the full songs list, while v5 Catalog loads the packaged catalog only.
- [x] Compare legacy history shape with v5 `playedAt` shape and document that original timestamps are unavailable.
- [x] Compare legacy per-track statistics with v5 aggregate statistics and identify fields that would be lost.
- [x] Compare legacy repeat `once` / `infinite` semantics with v5 `off` / `all` / `one`.
- [x] Verify that current legacy collection import drops playlist description/folder/pin/timestamp metadata.
- [x] Verify the current saved-queue Store has no import path from the v4.26 key and `tracks[]` shape.
- [x] Document direct conversion, lossy conversion, unsupported features, and a proposed preview/commit/rollback contract.
- [ ] Implement approved converters in their assigned phase; do not synthesize unknown playback timestamps.
- [ ] Test idempotence, duplicate IDs, missing IDs, ordering, limits, malformed nested fields, rollback, and restore with synthetic fixtures.
- [ ] Rehearse migration using a user-provided copy of actual v4.26 Local Storage data in an isolated browser profile (Phase 6).


## Foundation 39 — migration failure and recovery audit
- [x] Confirm legacy inspection reports storage read failures without mutating source keys.
- [x] Confirm migration preflight read failures occur before new writes.
- [x] Inject backup and payload write failures and inspect rollback behavior.
- [x] Reproduce rollback restoration failure and record the inaccurate success implication.
- [x] Reproduce an interrupted state with `user_data` present and schema marker absent.
- [x] Confirm existing migration backup can be overwritten by a later successful migration attempt.
- [x] Confirm stale preview candidate is not compared with current legacy source before commit.
- [x] Record that the migration snapshot has no user-facing restore flow in current source.
- [ ] Verify real browser quota failure and storage-denied behavior in isolated profiles.
- [ ] Verify browser/process termination between migration writes and recovery after reload.
- [ ] Verify multi-tab migration contention and lock/coordination strategy.
- [ ] Verify migration backup preview/restore with a user-provided copy of v4.26 Local Storage data (Phase 6).


## Foundation 40 — storage architecture and cross-tab consistency
- [x] Trace current localStorage ownership and identify per-Store in-memory snapshots and write boundaries.
- [x] Record stale cross-tab overwrite scenario from source behavior (not claimed as browser-reproduced).
- [x] Compare localStorage, IndexedDB, hybrid persistence and Service Worker Cache responsibilities.
- [x] Distinguish storage event notifications, BroadcastChannel messaging, Web Locks exclusion and IndexedDB transactions.
- [x] Record complete backup/restore and staged backend migration requirements.
- [ ] Reproduce two-tab stale write and conflict handling in supported desktop/mobile browsers.
- [ ] Verify IndexedDB commit/abort behavior, schema upgrade and quota failure in real browsers.
- [ ] Verify browser storage persistence request outcomes, eviction messaging and full export/restore.

## Foundation 41 — backup format and restore-process audit
- [x] Compare the actual v4.26 17-field backup export with the v5.00 current collection export.
- [x] Trace v5 collection import validation, replacement semantics, write-error in-memory rollback and missing preflight size guard.
- [x] Trace v4.26's 2 MiB import cap and sequential multi-key restore writes without a pre-restore snapshot.
- [x] Document the future versioned envelope, section manifest, preview, replace/merge, safety snapshot, commit, read-back verification and crash recovery requirements.
- [x] Record File API size handling, object URL lifecycle and SHA-256 digest limitations.
- [ ] Verify export download timing and file picker behavior in desktop/mobile browsers.
- [ ] Test oversized, malformed, truncated, unsupported-version and nested-invalid JSON files in real browsers.
- [ ] Test restore quota/write failure and process termination at each commit boundary.
- [ ] Rehearse full backup and restore using isolated copies of actual v4.26 and v5 user data.
- [ ] Verify accessibility of preview, confirmation, progress and recovery messaging.



## Foundation 42 — v5 data inventory (static audit)
- [x] Inventory all nine current `eve_player_v5_` persistence/migration keys from source.
- [x] Inventory all 19 v4.26 legacy source keys and verify they appear in the audit.
- [x] Distinguish active stores, migration payload/snapshot, packaged catalog, transient runtime state and derived data.
- [x] Confirm packaged catalog count/provider split (279; YouTube 217 / NicoNico 62).
- [x] Record legacy raw preservation separately from semantic runtime conversion.
- [x] Record cross-domain portability references and non-adoption decisions.
- [ ] Decide final full-backup section list and user-added track treatment in the assigned implementation/design phase.
- [ ] Verify all data domains against a user-provided copy of real browser storage in an isolated profile.
- [ ] Execute full backup/restore, interrupted restore and post-restore read-back checks in desktop/mobile browsers.


## Foundation 43 — backup section policy (static audit)
- [x] Map all current v5 user-data domains to a proposed backup section and priority tier.
- [x] Distinguish active user data, personal/session records, legacy archive, migration recovery snapshot, reproducible app assets and ephemeral runtime state.
- [x] Specify replace-by-default semantics and distinguish omitted sections from explicitly empty sections.
- [x] Record why history/statistics automatic merge is unsafe without stable event identity.
- [x] Require unresolved track IDs and unconverted legacy data to remain visible rather than silently dropping them.
- [x] Review cross-domain export/backup/restore references and document non-adoption decisions.
- [ ] Freeze final section schema after supported feature scope and persistence architecture are approved.
- [ ] Implement section serializers, preview, safety snapshot, commit, read-back verification and crash recovery in assigned phases.
- [ ] Execute real-browser full backup/restore and recovery tests using isolated user-data copies.


## Foundation 44 — user-added track and legacy library audit (static)
- [x] Inspect the real v4.26 save path and confirm the entire `songs` array is persisted under `eve_player_v2_tracks`.
- [x] Inspect the v4.26 YouTube/NicoNico add-track formats and generated record fields.
- [x] Inspect saved-library startup merge and provider-scoped deduplication behavior.
- [x] Confirm current v5 migration preserves legacy `tracks` raw but does not load it into the active packaged Catalog.
- [x] Confirm current v5 UI has no equivalent add-track form.
- [x] Document missing provenance, uncertain metadata, missing addedAt and future `userTracks` schema requirements.
- [x] Add static source assertions and a pinned v4.26 app.js fixture.
- [ ] Decide whether user-added remote video tracks remain in v5 product scope.
- [ ] Approve provider-specific user-track schema and validation limits.
- [ ] Test conversion, backup/restore, unavailable videos and malformed/duplicate provider IDs in real browser profiles.
- [ ] Rehearse with a user-provided copy of actual v4.26 local storage.


## Foundation 45 — Provider ID validation audit (static)
- [x] Compare legacy YouTube/NicoNico extraction and duplicate detection from pinned v4.26 source.
- [x] Compare v5 playback provider selection, YouTube provider validation, artwork checks, and migration checks.
- [x] Record the current NicoNico runtime-verification limitation.
- [x] Propose provider-scoped identity and separate syntax validity from runtime availability.
- [ ] Confirm accepted ID syntax against current official provider specifications.
- [ ] Verify YouTube and NicoNico playback/availability in supported browsers.
- [ ] Rehearse user-added track migration using a copied real v4.26 library.
