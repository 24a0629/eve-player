## Foundation 45 — provider-specific track ID validation audit

- Audited v4.26 URL extraction, provider inference, and case-folded duplicate detection.
- Compared v5.00 playback, YouTube provider, artwork, NicoNico placeholder, and migration validation boundaries.
- Added a proposed `{provider, id}` identity contract and separated syntactic validity from runtime availability.
- Added static audit tests; no product runtime behavior or data schema changed.

## Foundation 44 — user-added track and legacy library migration audit
- Added `docs/USER_TRACK_MIGRATION_AUDIT_FOUNDATION44.md` after inspecting the actual v4.26 source archive and current v5.00 source.
- Confirmed that v4.26 `eve_player_v2_tracks` persists the complete active `songs` array, including user-added YouTube/NicoNico entries; documented the legacy record shape and startup merge/deduplication behavior.
- Confirmed v5 migration preserves legacy `tracks` as raw payload but the active Catalog is built from packaged `data/songs.json`; no current user-track runtime conversion or add-track UI was found.
- Recorded provenance, provider-scoped identity, unknown metadata, missing timestamp, validation and backup implications.
- Added seven static source-audit tests and a pinned v4.26 source fixture.
- No product persistence, migration, playback, catalog or UI behavior changed. Phase 0 remains open; browser/provider/user-data verification remains pending.

## Foundation 43 — full-backup section policy and restore semantics
- Added `docs/BACKUP_SECTION_POLICY_FOUNDATION43.md`, turning the Foundation 42 data inventory into proposed backup tiers and section-by-section restore semantics.
- Classified preferences, collections and saved queues as essential user data; queue, history and statistics as personal/session records; legacy payload and migration snapshots as compatibility/recovery material; app assets as reproducible package data; and live provider state as ephemeral.
- Proposed explicit section replacement by default, distinct omitted-vs-empty semantics, no automatic history/statistics merge, queue restore without autoplay, and preservation of unresolved track IDs.
- Kept user-added legacy tracks, unconverted legacy payloads and migration safety snapshots visible as unresolved design decisions rather than claiming they are active v5 features.
- Reviewed Mozilla Firefox backup/export, Google Takeout and Obsidian backup guidance; distinguished portable export, application-specific restore, sync and off-device backup.
- Added eight static policy/source consistency tests. No product storage, migration, playback, export/import or UI behavior changed. Phase 0 remains open.
- Automated tests: 154/154 passed; browser restore and real-user-data recovery remain unverified.

## Foundation 42 — v5 data inventory and backup coverage audit
- Added `docs/V5_DATA_INVENTORY_FOUNDATION42.md` to inventory the nine current v5 persistence/migration keys, all 19 legacy keys, packaged catalog, transient runtime state and derived data.
- Mapped preferences/appearance, collections, saved queues, NEXT UP, listening history and statistics to their actual stores and payload shapes.
- Distinguished raw legacy payload preservation from semantic migration into active v5 features; identified legacy domains still retained but not runtime-restored.
- Confirmed the packaged 279-track catalog (217 YouTube / 62 NicoNico) is app data, while legacy user-added tracks can remain preserved without entering the current runtime Catalog.
- Reviewed Pocket Casts OPML and diagnostic database exports, Obsidian plain-file vault storage and RFC 8216 playlist structure as cross-domain portability examples; no OPML/M3U feature was adopted.
- Proposed full-backup coverage and restore classifications without freezing the final schema. No product storage, migration, playback or UI behavior changed. Phase 0 remains open.
- Automated tests: 146 passed; browser storage, real user data and full restore remain unverified.

# Changelog

## Foundation 41 — backup format and restore-process audit
- Added `docs/BACKUP_RESTORE_AUDIT.md` comparing the 17-field v4.26 full backup with the current v5 collection-only export/import.
- Confirmed that v5's current export includes only collection favorites and playlists; preferences, saved queues, history, statistics and other data domains are not part of this backup.
- Recorded that v5 import replaces collection data without a pre-read file-size guard, preview, pre-restore safety snapshot or post-write read-back verification.
- Confirmed that v4.26 has a 2 MiB import limit and broader coverage, but restores multiple Local Storage keys sequentially without a pre-restore snapshot or multi-key rollback.
- Specified future requirements for a versioned envelope, section manifest, validation, preview, replace/merge semantics, verified safety snapshot, commit, read-back verification and recovery.
- Reviewed MDN File API/object URL/SubtleCrypto digest and OWASP untrusted-file guidance; clarified that an unkeyed digest is not authentication or encryption.
- Added static audit tests. No product storage, migration, playback or user-data behavior changed. Phase 0 remains open.
- Automated tests: 139 passed; browser file operations, restore failure and real-user-data restore remain unverified.

## Foundation 38 — data loss and conversion feasibility audit
- Added `docs/V426_V5_DATA_RECONCILIATION.md` to classify all 17 legacy backup fields by direct conversion, lossy conversion, or missing runtime support.
- Verified that the v4.26 and v5.00 built-in catalogs are identical across all 279 records and fields; documented that legacy user-added tracks can still remain in the old saved track array without being merged into the v5 runtime catalog.
- Documented that legacy history has no playback timestamp, so v5 `playedAt` cannot be reconstructed honestly; no synthetic timestamps should be invented.
- Compared per-track legacy listening statistics with v5 aggregate statistics and recorded details that cannot fit the current v5 shape.
- Compared repeat-mode semantics: legacy `once` is distinct from v5 `one`, while legacy `infinite` maps to the repeated-current-track behavior.
- Identified playlist metadata dropped by current collection import and the missing legacy saved-queue import path.
- Added source-level tests for catalog identity, data-shape differences, metadata loss, and unsupported saved-queue import.
- Corrected the v4.26 data-schema description of `playback`: it stores last-track metadata; playback preferences live in `settings`.
- Reviewed Dexie versioned schema-upgrader and transaction guidance; no IndexedDB decision made.
- No product storage, migration, playback, or user-data behavior changed. Phase 0 remains open.
- Automated tests: 119 passed; browser/provider/PWA/real-user-data acceptance remains pending.

## Foundation 37 — legacy data migration field audit
- Added `docs/V426_V5_DATA_MIGRATION_AUDIT.md` mapping all 17 v4.26 backup fields to v5 retention, semantic conversion and runtime use.
- Found a real-schema mismatch in legacy preference import: v4.26 stores `volumeLevel`, `repeatMode` and `shuffleEnabled` in `settings`, while the v5 importer reads different field names/locations.
- Recorded old/new shape mismatches for history, statistics, playback queue and saved queues, plus the distinction between migration payload retention and runtime store restoration.
- Added Node.js audit tests reproducing the settings mismatch, actual legacy field locations and nullable-field validation edge case.
- Reviewed MDN and W3C IndexedDB transaction/rollback guidance as future architecture input; no storage technology decision made.
- No product migration, persistence or playback behavior changed. Phase 0 remains open.
- Automated tests: 110 passed after Foundation 37 changes; browser/provider/PWA/real-user-data acceptance remains pending.

## Foundation 36 — v4.26 operation parity audit
- Added `docs/V426_OPERATION_PARITY_AUDIT.md` with a semantic comparison of legacy controls, event paths and current v5 equivalents.
- Recorded the v4.26 `save-current-queue` control as an orphaned button: its function exists but no event binding was found.
- Distinguished dynamic template-ID bindings from genuinely unbound controls.
- Routed legacy playback, queue, library, collection, player-presentation and backup gaps to later phase candidates.
- Added static audit tests. No product behavior or user data schema changed.

## Foundation 35 — UI操作経路監査（Phase 0）
- 画面上の操作を、イベント→PlaybackManager/Store→永続化または画面更新まで静的に追跡。
- 67 HTML IDsと61個の一意なアプリIDセレクターを再照合し、不一致0件を確認。
- 動的に生成されるライブラリ行、キュー、保存キュー、プレイリスト、セクションカスタマイザーの操作経路を記録。
- 音量初期化、YouTube非同期エラー、intervalの破棄、bulk queue書き込み、コレクション専用バックアップ表示など9件の課題を記録。
- `docs/UI_INTERACTION_TRACE.md` と `tests/ui-interaction-audit.test.mjs` を追加。
- README、受入チェック、バージョン、Service Workerキャッシュ名をFoundation 35へ更新。
- アプリの機能動作・保存データ形式は変更していない。Phase 0は継続中。
- 自動テスト: Foundation 35で99/99成功（Node.js）。ブラウザ実機/Provider/PWA/実ユーザーデータ移行は未検証。

## Foundation 34 — 機能・データ対応監査（Phase 0）

- v4.26の主要機能とv5.00の実装状況を、実装あり/部分実装/未実装/保持のみ/未確認に分類したクロスウォークを追加。
- 旧バックアップ17項目それぞれについて、v5移行ペイロードへの保持、意味変換、画面利用の状態を整理。
- v5 UIの領域ごとに、静的ソースで確認できる操作と実機未検証の範囲を記録。
- 「移行ペイロードに保持される」ことと「v5機能として復元される」ことを明確に分離。
- ローカルデータの可搬性、バックアップ検証、プレビュー、ロールバック、長期互換形式に関する参考資料を追加。
- README、Phase 0監査資料、受入テスト、バージョン、Service Workerキャッシュ名をFoundation 34へ更新。
- アプリの機能動作・既存データ形式は変更していない。Phase 0は継続中。
- 自動テスト: 96/96成功（Node.js）。ブラウザ実機/Provider/PWA/実ユーザーデータ移行は未検証。


## Foundation 33 — v5.00内部構造監査（Phase 0）
- 22 JavaScript modules, imports, responsibilities and likely unused queue module inventoried.
- Compared 67 HTML IDs against 61 distinct app selector IDs; no missing static ID references found.
- Audited provider boundary, persistence ownership, service worker cache handling, and test coverage.
- Recorded implementation-phase findings: NicoNico provider placeholder, provider volume initialization review, autoplay-blocked event review, queue abstraction usage, persistence split, lifecycle cleanup, event-listener isolation, legacy migration gaps, and cache cleanup scope.
- Added `docs/V5_INTERNAL_AUDIT.md`; updated Phase 0 audit, README and version labels.
- Reviewed official YouTube IFrame API and MDN Web Storage / CacheStorage / Service Worker references.
- No existing app feature was deleted, merged, redesigned, or behaviorally modified.

## Foundation 32 — Phase 0 総合再監査
- v4.26の画面・DOM ID・名前付きfunction・保存キー・バックアップ項目をインベントリ化。
- Foundation 1および2〜31のアーカイブを確認し、Foundation 0の独立アーカイブが現Libraryで確認できないことを記録。
- Foundation 31のPhase 0完了判定を撤回し、Phase 0継続へ修正。
- 音楽プレイヤー以外も含む参考資料調査ログを追加し、全Phaseでの継続調査ルールを記録。
- 既存機能の削除・改変・統合・再設計は実施せず、担当Phaseで扱う方針を明記。
- package version、Service Worker cache、画面のFoundation表示を32へ更新。


## Foundation 26
- Added playlist-level up/down ordering controls.
- Persisted playlist order and added rollback when storage writes fail.
- Added playlist track counts to collection headers.
- Added ordering persistence and failure-rollback tests.

# Changelog

## Foundation 33 — v5.00内部構造監査（Phase 0）
- 22 JavaScript modules, imports, responsibilities and likely unused queue module inventoried.
- Compared 67 HTML IDs against 61 distinct app selector IDs; no missing static ID references found.
- Audited provider boundary, persistence ownership, service worker cache handling, and test coverage.
- Recorded implementation-phase findings: NicoNico provider placeholder, provider volume initialization review, autoplay-blocked event review, queue abstraction usage, persistence split, lifecycle cleanup, event-listener isolation, legacy migration gaps, and cache cleanup scope.
- Added `docs/V5_INTERNAL_AUDIT.md`; updated Phase 0 audit, README and version labels.
- Reviewed official YouTube IFrame API and MDN Web Storage / CacheStorage / Service Worker references.
- No existing app feature was deleted, merged, redesigned, or behaviorally modified.

## Foundation 25
- Added playlist duplication, preserving ordered track IDs and unresolved IDs.
- Added per-playlist multi-select, including unresolved track IDs.
- Added bulk removal with confirmation and rollback on storage failure.
- Added bulk move to another playlist, preserving source order and deduplicating destination IDs.
- Updated README and footer version.

# Changelog

## Foundation 33 — v5.00内部構造監査（Phase 0）
- 22 JavaScript modules, imports, responsibilities and likely unused queue module inventoried.
- Compared 67 HTML IDs against 61 distinct app selector IDs; no missing static ID references found.
- Audited provider boundary, persistence ownership, service worker cache handling, and test coverage.
- Recorded implementation-phase findings: NicoNico provider placeholder, provider volume initialization review, autoplay-blocked event review, queue abstraction usage, persistence split, lifecycle cleanup, event-listener isolation, legacy migration gaps, and cache cleanup scope.
- Added `docs/V5_INTERNAL_AUDIT.md`; updated Phase 0 audit, README and version labels.
- Reviewed official YouTube IFrame API and MDN Web Storage / CacheStorage / Service Worker references.
- No existing app feature was deleted, merged, redesigned, or behaviorally modified.

## Foundation 23
- Added conversion from saved queues to playlists.
- Added conversion from playlists to saved queues.
- Preserved track order and unresolved track IDs during conversion.
- Added validation and rollback for failed storage writes.

# Changelog

## Foundation 33 — v5.00内部構造監査（Phase 0）
- 22 JavaScript modules, imports, responsibilities and likely unused queue module inventoried.
- Compared 67 HTML IDs against 61 distinct app selector IDs; no missing static ID references found.
- Audited provider boundary, persistence ownership, service worker cache handling, and test coverage.
- Recorded implementation-phase findings: NicoNico provider placeholder, provider volume initialization review, autoplay-blocked event review, queue abstraction usage, persistence split, lifecycle cleanup, event-listener isolation, legacy migration gaps, and cache cleanup scope.
- Added `docs/V5_INTERNAL_AUDIT.md`; updated Phase 0 audit, README and version labels.
- Reviewed official YouTube IFrame API and MDN Web Storage / CacheStorage / Service Worker references.
- No existing app feature was deleted, merged, redesigned, or behaviorally modified.

## Foundation 21
- Added playlist-wide NEXT UP enqueue while preserving playlist order.
- Added direct playlist playback: starts the first track and queues the remainder. Existing NEXT UP replacement requires confirmation.
- Added queue item up/down controls with persisted order.
- Added bulk queue operations and reorder tests.


## v5.00 Foundation 8
- v4.26レガシーデータの詳細検査を追加
- 移行前バックアップと明示的な移行ボタンを追加
- 既存v5データへの上書きを拒否
- 書き込み失敗時のロールバックを追加
- 旧データは移行後も保持
- データ移行の自動テストを追加

## v5.00 Foundation 7
- 再生履歴・基本統計・NEXT UP保存
- シャッフルサイクル・エラー自動スキップ


## v5.00 Foundation 9
- Added migrated collection normalization and safe reading.
- Added a collection view for favorites and playlists, including unmatched track counts.
- Kept v4.26 source keys and imported payload unchanged.
- Added user-data restoration tests.


## Foundation 10
- Added persistent favorites and playlist CRUD.
- Added playlist track add/remove controls.
- Added JSON collection backup export/import with validation.
- Kept migrated legacy collections read-only and separate to avoid destructive merging.


## Foundation 11
- Restore the read-only legacy playlist view and add explicit legacy collection merge.
- Preserve existing v5 collections and legacy storage; merge by stable playlist ID and deduplicate track IDs.
- Retain unmatched legacy track IDs and make repeated imports idempotent.
- Strengthen collection backup validation and add merge/atomicity tests.

## Foundation 12
- 設定ストアを追加し、音量・リピート・シャッフルを保存
- 旧設定・再生設定の明示的な取り込みを追加
- 旧テーマ値と未知の設定項目を保持（テーマ描画は未適用）


## v5.00 Foundation 13
- カラーテーマ機能を追加（Midnight / Ocean / Ember / Paper）。
- テーマ選択の永続化・起動時復元を実装。
- 旧テーマ値は安全のため保持し、未確認の値を自動変換しない。


## v5.00 Foundation 14
- Add Balanced, Compact, and Visual layout presets, independent of color themes.
- Persist selected layout and restore it on startup.
- Add responsive layout styling without hiding player/library features.


## Foundation 15
- セクション単位で表示・非表示を切り替えられる表示カスタマイズを追加。
- ライブラリ・NEXT UP、コレクション、履歴・統計、設定、データ移行の並び順を変更可能。
- 表示設定は既存の設定保存領域に保存し、次回起動時に復元。
- 初期化ボタンで標準の表示・並び順に戻せる。
- プレイヤー本体とヘッダーは常時表示として固定。

## Foundation 16
- 設定画面を基本設定と詳細設定に整理
- 現在のテーマ・レイアウトを表示するサマリーを追加
- テーマ・レイアウトをまとめて初期化する操作を追加


## Foundation 17
- Added persistent, horizontally scrollable primary navigation for playback, library, collections, history, and preferences.
- Added section anchors, keyboard focus styling, smooth scrolling, reduced-motion support, and mobile navigation behavior.
- Improved sticky navigation layering and page section spacing.

## v5.00 Foundation 18
- Reworked the player presentation: artwork, now-playing metadata, accessible icon controls, responsive timeline and volume controls.
- Added safe YouTube thumbnail fallback and playback-state styling.

## v5.00 Foundation 19
- Added library category filtering and title/category sorting.
- Added list/card display switching with persistent-in-session view selection.
- Added lazy-loaded YouTube thumbnails with safe fallback artwork for unavailable/non-YouTube thumbnails.
- Added responsive library toolbar and card layout.
- Added unit tests for search, filtering, sorting, category discovery, and source immutability.
- Automated tests: 50 passed. Browser runtime verification remains pending.


## Foundation 20
- ライブラリに複数選択UIを追加。選択曲をNEXT UPへ一括追加可能
- 表示中の曲を一括選択／一括解除
- 現在再生中の曲をライブラリ内で強調表示
- 曲詳細パネル（ID、カテゴリ、配信元、YouTubeリンク）を追加
- 279曲のデータは維持

## Foundation 23
- NEXT UPの内容を名前付き保存
- 保存キューの一覧・復元・追加
- 保存キューの名前変更・削除
- 不明な曲IDを保持し、未照合件数を表示


## Foundation 27
- 空のプレイリストに説明とライブラリへのショートカットを追加
- 登録曲数・利用可能曲数・未照合曲数を区別する集計を追加
- プレイリスト集計の自動テストを追加


## Foundation 28
- ライブラリの複数選択曲をプレイリストへ一括追加する機能を追加。
- 重複除外、曲IDの事前検証、保存失敗時のロールバックを実装。
- 一括追加の自動テストを追加。

## Foundation 29
- プレイリスト同士の比較機能を追加。共通曲・左側のみ・右側のみを件数と曲名で確認可能。
- 未照合IDも比較対象として保持し、見つからない曲を誤って共通扱い・除外しない。
- 比較は読み取り専用で、プレイリストの内容や順序を変更しない。
- 比較ロジックの自動テストを追加。


## Foundation 30
- Connect favorites with the other collection workflows: add favorites to NEXT UP, create a playlist from favorites, and add individual favorites to playlists.
- Add selected playlist tracks to favorites or save the selection as a saved queue.
- Add available tracks from a saved queue to favorites while preserving unresolved IDs in the saved queue.
- Add transactional favorite bulk operations and rollback for saved-queue rename/delete failures.
- Add automated tests for favorite deduplication, validation, persistence, and rollback.
- Keep existing playlist/saved-queue conversions and playlist-to-playlist moves without duplicating those features.


## Foundation 31 — Phase 0 Audit
- Audited the v4.26 archive and Foundation 30 implementation, including legacy feature coverage and data migration boundaries.
- Confirmed the 279-track catalog is identical across v4.26 and v5.00 (102 MV/cover, 115 Topic, 62 NicoNico).
- Matched all 19 v4.26 Local Storage keys against the migration map.
- Fixed legacy data shape validation: notes, daily pick, and radio are objects, not arrays.
- Added tests for real v4.26 data shapes, all-key backup snapshots, source-key preservation, and malformed-type rejection.
- Added `docs/PHASE0_AUDIT.md` with feature parity, known migration gaps, protection policy, and Phase 0 completion decision.
- Phase 0 static audit is complete; actual user-data migration and browser/provider acceptance tests remain pending.


## Foundation 39 — Migration failure and recovery audit
- Added `docs/MIGRATION_FAILURE_RECOVERY_AUDIT.md` covering preflight reads, backup writes, payload writes, schema marker behavior, rollback, retries, stale previews, and restore gaps.
- Added fault-injection tests for read failures, quota-like write failures, rollback failure, interrupted state, pre-existing backup overwrite, and stale candidates.
- Identified a critical recovery reporting issue: rollback exceptions are swallowed, so partial v5 data may remain while the thrown message implies rollback succeeded.
- Identified a commit-marker mismatch: startup reads `user_data` without checking `schema_version`, allowing an interrupted state to be consumed while retry is blocked.
- Recorded the lack of a user-facing restore path for the migration snapshot and the possibility of overwriting a previous snapshot.
- Reviewed MDN Web Storage quota and IndexedDB transaction/abort references; no storage technology decision made.
- Product migration/storage/playback behavior unchanged. Automated tests: 128/128 passed; real-browser interruption/quota/multi-tab and user-data restore remain unverified. Phase 0 remains open.


## Foundation 40 — Storage architecture and cross-tab consistency audit

- Added `docs/STORAGE_ARCHITECTURE_AUDIT.md` covering localStorage, IndexedDB and hybrid options, stale cross-tab writes, Web Locks/BroadcastChannel/storage events, transaction boundaries, backup/restore requirements and storage lifecycle.
- Recorded source-derived risk that multiple tabs can overwrite each other's stale in-memory Store snapshots.
- IndexedDB remains a candidate, not an adopted backend; no product persistence or migration logic changed.
- Added static audit tests and updated README, Phase 0 audit, reference research, acceptance checklist and build/cache labels.
- Automated tests: 133/133 passing. Real-browser multi-tab, quota, IndexedDB and restore acceptance remain outstanding.
