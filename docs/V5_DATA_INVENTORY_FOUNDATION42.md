# v5.00 saved-data inventory — Foundation 42

**Position:** Phase 0 / source inventory and classification only. No product persistence, migration, playback or UI behavior changed.  
**Baseline:** Foundation 41.  
**Checked:** 2026-12-07.

## 1. Executive summary

The current v5.00 source has nine named `eve_player_v5_` keys in its persistence/migration paths. They do not all represent the same kind of data: five are active user-facing stores, two are migration payload/commit metadata, one is a migration safety snapshot, and one is the app's saved playback queue/history/statistics split across three separate keys (counted individually below). More precisely, the nine keys are:

- `eve_player_v5_preferences`
- `eve_player_v5_collections`
- `eve_player_v5_saved_queues`
- `eve_player_v5_queue`
- `eve_player_v5_history`
- `eve_player_v5_stats`
- `eve_player_v5_user_data`
- `eve_player_v5_schema_version`
- `eve_player_v5_migration_backup`

There are also 19 v4.26 legacy keys listed in `assets/js/data/legacy-map.js`. Migration snapshots these raw values and preserves the original keys; it does not mean every field has been semantically converted into an active v5 feature.

The packaged catalog contains 279 records (217 YouTube / 62 NicoNico). It is shipped as `data/songs.json`, not a user-generated persistence store. The v4.26 legacy `tracks` payload can contain a user-side track array, but the current v5 runtime Catalog loads the packaged JSON; the old `tracks` payload is retained inside migration data rather than merged into the active Catalog.

## 2. Active v5 persistence inventory

| Key | Owner / source | Stored content | User value | Backup classification | Current caveat |
|---|---|---|---|---|---|
| `eve_player_v5_preferences` | `PreferencesStore` | `schemaVersion`; playback volume/repeat/shuffle; appearance theme/layout/section visibility+order; retained legacy settings/theme | Important user configuration | **Include** | This is the only current location for appearance sections. Legacy setting fields may remain opaque in `legacySettings`. |
| `eve_player_v5_collections` | `CollectionStore` | schema version, favorite track IDs, playlist IDs/names/ordered track IDs | High-value user-created organization | **Include** | Playlist description/folder/pin/createdAt metadata from v4.26 is not represented by this current schema. Unknown track IDs are retained in ID lists. |
| `eve_player_v5_saved_queues` | `SavedQueueStore` | saved queue IDs, names and ordered track IDs | High-value user-created lists | **Include** | Old v4.26 `savedQueues[].tracks[]` has no current import path; preserve and convert explicitly. |
| `eve_player_v5_queue` | `PlaybackManager` | current NEXT UP queue as track objects | Useful session continuity | **Include, optional restore** | Contains track object snapshots rather than only stable IDs. Decide whether restore should replace, append, or ask. |
| `eve_player_v5_history` | `PlaybackManager` | up to 100 `{track:{id,title}, playedAt}` records | Personal listening record | **Include** | UI currently displays only the latest 20. Legacy v4.26 history lacks the same timestamp contract; do not fabricate times. |
| `eve_player_v5_stats` | `PlaybackManager` | playCount, per-track counts, totalListeningSeconds, lastPlayedAt | Personal usage statistics | **Include** | Legacy statistics have a different shape and require an explicit conversion/report. |

### Important runtime-only state (not currently persisted as a standalone field)

- Current playing track/provider, provider object, playback status, current position, buffering state, `busy`, error-skip counter, per-session track marker, and shuffle-cycle `playedIds` are runtime/session state in `PlaybackManager`.
- UI-only state includes current seek interaction, listening-time sub-second remainder, and the 500 ms update loop's timing state.
- Repeat and shuffle preferences are persisted in `preferences`; the live `PlaybackManager` fields themselves are initialized in memory and set by UI interaction.
- Whether to restore the last playing track or playback position is a product decision, not an automatic consequence of including the queue/history.

## 3. Migration and legacy preservation inventory

| Key | Legacy domain | v5 current status | Future backup / migration treatment |
|---|---|---|---|
| `eve_player_v5_user_data` | Parsed v4.26 migration payload | Raw legacy values are retained in one JSON object; reader currently reads the payload without checking the schema marker | **Include until conversion is proven complete**; inventory each subsection and track conversion status |
| `eve_player_v5_schema_version` | v5 payload schema marker | Migration metadata, not user content | Include in internal safety snapshot/diagnostics; do not expose as user data section |
| `eve_player_v5_migration_backup` | Pre-migration snapshot of all 19 legacy keys | Raw original values captured before migration | **Preserve as recovery material**; backup retention/restore UX still missing |

The 19 legacy keys currently enumerated by `LEGACY_KEYS` are:

1. `eve_player_v2_tracks`
2. `eve_player_v2_history`
3. `eve_player_v2_theme`
4. `eve_player_v2_favorites`
5. `eve_player_v2_playlists`
6. `eve_player_v2_queue`
7. `eve_player_v4_saved_queues`
8. `eve_player_v3_settings`
9. `eve_player_v3_playback`
10. `eve_player_v4_track_notes`
11. `eve_player_v415_listening_stats`
12. `eve_player_v416_daily_pick`
13. `eve_player_v418_radio`
14. `eve_player_v420_smart_rules`
15. `eve_player_v422_smart_sort`
16. `eve_player_v426_ambient`
17. `eve_player_v414_folders`
18. `eve_player_v4_playlist_sort`
19. `eve_player_v23_niconico_migrated`

### Legacy subsection conversion status

| Legacy subsection | Current v5 handling | Classification |
|---|---|---|
| `favorites`, `playlists` | Can be normalized into the collection view and imported into `CollectionStore` | Partial conversion; playlist metadata is lost by current target schema |
| `settings`, `playback`, `theme` | Preferences import maps selected known fields; unknown legacy settings are retained | Partial conversion; exact old field names/semantics need mapping |
| `tracks` | Retained in raw migration payload; not merged into packaged runtime Catalog | Preserved, not runtime-restored |
| `history`, `statistics` | Retained in raw migration payload; not converted into current playback stores | Preserved, not runtime-restored |
| `queue`, `savedQueues` | Retained in raw migration payload; current saved queue store does not import old `tracks[]` shape | Preserved, not runtime-restored |
| `notes`, `folders`, `playlistSort`, `dailyPick`, `radio`, `smartRules`, `smartSort`, `ambient`, `niconicoMigration` | Retained in raw migration payload; no corresponding complete current runtime restore path established | Preserved, feature mapping/retention decision pending |

**Critical distinction:** raw preservation is not semantic migration, and a field being present in `user_data` does not prove the corresponding feature works in v5.00.

## 4. Packaged and derived data

| Data | Source | Classification | Backup decision |
|---|---|---|---|
| Built-in 279-track catalog | `data/songs.json` | Versioned app asset, reproducible from the app package | Normally exclude from personal backup; record app/catalog version or digest instead |
| CSS, JavaScript, icons, manifest, service worker | App package | Program/application assets | Exclude from user-data backup |
| Track display objects resolved from IDs | Catalog + collection/queue IDs | Derived view data | Do not duplicate unless a queue intentionally stores a portable track snapshot |
| `missingTrackIds`, counts, summary text | Derived from stored IDs and available catalog | Derived diagnostics | Recompute; preserve original unknown IDs, not generated summaries |
| YouTube thumbnail URL/artwork | Provider/catalog-derived | Remote/derived media | Do not package remote artwork by default; re-resolve at runtime |

## 5. Proposed full-backup coverage matrix (not an implemented format)

| Section | Include? | Default restore behavior candidate | Reason / open question |
|---|---|---|---|
| Preferences | Yes | Replace section | User configuration; clarify unknown future fields |
| Favorites and playlists | Yes | Replace or explicit merge | Core user-created data; define ID collision/order behavior |
| Saved queues | Yes | Replace or explicit merge | Core user-created data; preserve unresolved IDs |
| NEXT UP queue | Yes, optional | Preview then replace/append/skip | Session-oriented and may be stale |
| Listening history | Yes, optional | Replace or merge by stable event identity | Personal record; legacy timestamps may be absent |
| Statistics | Yes, optional | Replace; conversion report for legacy schema | Aggregates can be double-counted if merged naively |
| Legacy unmigrated sections | Preserve in compatibility section or separate legacy archive | Never silently map to empty | Prevent loss while feature decisions remain open |
| User-added tracks | Include if supported/confirmed | Restore records with source/provider availability report | Current v5 Catalog does not yet merge legacy custom tracks |
| Built-in catalog and app assets | No | Reacquire from app version | Avoid duplicating packaged static data |
| Current provider/playback position | Not by default | Start stopped; optional resume feature separately | Provider state may be invalid or unavailable later |

A full backup should declare included sections in a manifest. Omitted sections must be distinguishable from intentionally empty sections. A collection-only export must continue to be named and described as collection-only.

## 6. Cross-domain reference notes

- **Pocket Casts OPML export/import:** a focused portability format transfers followed podcast subscriptions between apps. Its help documentation explicitly notes that folders/categories from another app are not imported. This is a useful example of a narrowly scoped export whose coverage limits are explicit; it is not a model for a complete application backup. [OPML export](https://support.pocketcasts.com/knowledge-base/opml-export/) / [OPML import](https://support.pocketcasts.com/knowledge-base/opml-import/).
- **Pocket Casts database export:** its support documentation distinguishes a support-only diagnostic database export from an end-user account-data export. This reinforces that a raw database dump and a portable user backup are different deliverables. [Exporting the App Database](https://support.pocketcasts.com/knowledge-base/exporting-the-app-database/).
- **Obsidian vault storage:** notes are ordinary Markdown files in a user-managed folder, while app settings live in a separate `.obsidian` folder. This separation is a useful portability pattern: user-authored content and app-specific configuration can have separately documented backup policies. [How Obsidian stores data](https://obsidian.md/help/data-storage).
- **RFC 8216 / M3U-derived playlists:** playlist files use a defined text syntax and UTF-8 requirements. This is a possible future interoperability route for exporting track references, but provider URLs/IDs and app-specific metadata would need an explicit mapping. [RFC 8216](https://www.rfc-editor.org/rfc/rfc8216.html).

These references are design examples only. No OPML/M3U import/export or filesystem vault architecture is being adopted in Foundation 42.

## 7. Foundation 42 findings and decisions

### Findings

1. The active v5 persistence is split across six user-facing stores/keys: preferences, collections, saved queues, queue, history and statistics.
2. Migration metadata and raw legacy data occupy three additional v5 keys.
3. All 19 legacy source keys are captured in the migration snapshot, but current runtime conversion is partial.
4. The packaged catalog is 279 records and is not user-owned data. Legacy user-added track records can remain preserved without being available in the active v5 Catalog.
5. The current full-backup section list cannot be frozen until the product decisions for legacy notes/folders/radio/smart rules/ambient, user-added tracks, and session queue/history are made.

### Decisions for later phases

- Keep app assets and built-in catalog out of normal user backup; identify the catalog/app build in the envelope.
- Include user preferences, collections and saved queues in a future full backup.
- Treat queue/history/statistics as optional sections with explicit restore semantics.
- Preserve unmigrated legacy data until a field-by-field conversion or intentional deprecation decision is approved.
- Do not silently drop unknown track IDs, legacy sections or unknown future fields.
- Do not restore active provider/player position by default.

### Not decided

- Final full-backup schema and exact section names.
- Whether raw legacy data is embedded in every full backup or offered as a separate compatibility archive.
- Merge semantics for history/statistics and duplicate playlist/queue IDs.
- User-added track support and provider availability reporting.
- Whether portable playlist export (e.g. M3U-style ID references) is worthwhile.
- Whether backup encryption, checksum, signing, or cloud sync is required.

## 8. Verification boundary

- Inventory is based on source inspection of Foundation 41.
- Catalog count/provider split was counted from `data/songs.json`.
- Static Node tests verify the documented key inventory and classification references.
- No browser storage profile, real user data, import/export, restore, multi-tab or provider playback was exercised.
- Phase 0 remains open; no product behavior was changed.
