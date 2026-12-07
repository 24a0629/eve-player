# v5.00 Internal Structure Audit — Foundation 33

**Status:** Phase 0 / static audit in progress  
**Baseline:** Foundation 32 archive  
**Audit scope:** source modules, dependency graph, DOM wiring, persistence, provider boundaries, Service Worker, and automated-test coverage.  
**Change policy:** this Foundation records findings only. It does not remove, merge, redesign, or alter existing application behavior. Those decisions belong to their assigned implementation phase unless a later safety/correctness issue requires an explicitly documented exception.

## 1. Snapshot summary

| Item | Static result |
|---|---:|
| JavaScript modules under `assets/js` | 22 |
| JavaScript source files | 22 |
| Automated test files | 14 |
| Existing automated tests before this audit test | 90 passing |
| HTML element IDs | 67 unique |
| Distinct ID selectors referenced by `app.js` | 61 |
| Missing ID selector references | 0 |
| Main navigation destinations | 5 |
| User-customizable sections | 5 |
| Local persistence keys used by v5 | 8 |
| External player providers registered | 2 (YouTube and NicoNico) |

These are static source counts, not proof that every UI action or provider works in a browser.

## 2. Module inventory

| Area | Module | Responsibility observed in source | Current assessment |
|---|---|---|---|
| Entry | `app.js` | Wires DOM, stores, provider manager, playback, settings, migration, collection actions and rendering | Large orchestration module; UI and domain logic are mixed. Review in future architecture/UX work. |
| Core | `core/state.js` | Creates lifecycle, library, playback, migration and error state | Small state factory. |
| Core | `core/events.js` | In-memory event bus with subscribe/unsubscribe/emit | No listener exception isolation observed. |
| Core | `core/lifecycle.js` | Loads catalog and emits ready/error events | Minimal startup lifecycle; no teardown lifecycle. |
| Data | `data/storage.js` | JSON read/write, remove, snapshot and restore helpers | Not all stores use this abstraction. |
| Data | `data/legacy-map.js` | Maps 19 v4.26 storage keys | Read-only legacy mapping. |
| Data | `data/migration.js` | Reads legacy keys, validates broad value shapes, creates backup and writes v5 migration payload | Copies source payloads; does not itself fully normalize every legacy feature. |
| Data | `data/validation.js` | Exposes migration candidate validation | Validation delegates to migration module. |
| Data | `data/user-data.js` | Normalizes legacy favorites/playlists and reads migrated payload | Only selected legacy areas are converted to view models here. |
| Data | `data/preferences-store.js` | Persists volume, repeat, shuffle, theme, layout and section preferences | Uses localStorage directly. |
| Library | `library/catalog.js` | Catalog lookup/search | Core catalog wrapper. |
| Library | `library/library-view.js` | Search, category filter, sort and selection helpers | Pure view helpers. |
| Library | `library/queue-store.js` | In-memory queue add/remove/move/clear | No import reference found in current application source; candidate for later usage/architecture review, not deletion now. |
| Library | `library/collection-store.js` | Favorites, playlist CRUD, bulk operations, import/export and rollback | Uses localStorage directly. |
| Library | `library/saved-queue-store.js` | Saved queue persistence, resolution and missing-ID tracking | Uses localStorage directly. |
| Playback | `playback/playback-manager.js` | Queue, playback progression, repeat/shuffle, history, stats, provider routing | Central playback orchestrator; persistence is partly embedded in this class. |
| Providers | `providers/provider-base.js` | Provider interface-like base class | No formal capability declaration. |
| Providers | `providers/provider-manager.js` | Provider registration and lookup | Simple registry; no active-provider lifecycle or fallback selection. |
| Providers | `providers/youtube.js` | Loads YouTube IFrame API and controls player | API lifecycle/timeouts and event mapping are implemented; real browser/provider behavior remains unverified. |
| Providers | `providers/niconico.js` | NicoNico provider placeholder | `initialize()` deliberately throws; no playback implementation currently exists. |
| UI | `ui/library-ui.js` | Renders track rows/cards and queue controls | DOM construction and event binding are colocated. |
| UI | `ui/layout-customizer.js` | Defines, normalizes, applies and renders five customizable sections | Main sections can be hidden/reordered; player and header remain outside custom section list. |

## 3. Dependency and wiring observations

- `app.js` imports and wires nearly every subsystem directly.
- `startApplication()` loads `data/songs.json` and establishes the ready/error state.
- `PlaybackManager` talks to `ProviderManager`; provider choice is inferred from whether a track ID matches an 11-character YouTube-like pattern. Other IDs are routed to NicoNico.
- `CollectionStore`, `SavedQueueStore`, and `PreferencesStore` are constructed directly in the application entry point.
- `QueueStore` has no import reference in `app.js` or another runtime module in the current source snapshot; playback maintains its own queue instead.
- `StorageService` is passed to `PlaybackManager`, but preferences, collections, saved queues and migration still access browser storage through their own paths.
- No module bundler, transpiler, lint script, type checker, or dedicated browser E2E runner is declared in `package.json`.

## 4. DOM and navigation wiring

- `index.html` contains 67 unique IDs.
- `app.js` references 61 distinct ID selectors; static comparison found no missing IDs.
- Five primary navigation anchors target `#player`, `#library`, `#collection`, `#history`, and `#preferences`.
- Five customizable sections are defined: library/queue, collection, history, preferences, migration.
- `app.js` uses several required selectors without optional chaining (for example, the volume/seek/player controls and core search/navigation controls). The current HTML contains those elements, but future UI changes must preserve or deliberately revise these contracts.
- Many controls are created dynamically in `app.js`, `library-ui.js`, and `layout-customizer.js`; a selector/ID audit alone does not validate those generated interactions.

## 5. Persistence inventory

| Key | Owner | Data purpose | Current handling |
|---|---|---|---|
| `eve_player_v5_queue` | PlaybackManager | NEXT UP | JSON read/write; catalog load removes stale IDs |
| `eve_player_v5_history` | PlaybackManager | Recent play history | JSON read/write; capped by `maxHistory` |
| `eve_player_v5_stats` | PlaybackManager | Play count, per-track counts, listening seconds | JSON read/write |
| `eve_player_v5_preferences` | PreferencesStore | Playback and appearance preferences | JSON read/write; normalized on load/save |
| `eve_player_v5_collections` | CollectionStore | Favorites and playlists | JSON read/write; validation and rollback for many mutations |
| `eve_player_v5_saved_queues` | SavedQueueStore | Named queue snapshots | JSON read/write; rollback for rename/delete/save paths |
| `eve_player_v5_user_data` | Migration / user-data | Imported v4.26 payload | JSON payload; legacy keys retained |
| `eve_player_v5_schema_version` | Migration | Schema marker | String version marker |
| `eve_player_v5_migration_backup` | Migration | Snapshot of all legacy keys before migration | JSON backup |

There are **9** distinct v5 keys listed above: seven feature-data keys plus the schema marker and migration backup. `StorageService` is not yet the single persistence boundary.

### Data-flow note

The broad migration candidate preserves the values from the 19 legacy keys under `userData`. Subsequent feature-specific import paths currently handle preferences and collections separately. Legacy history, saved queues, notes, statistics, Daily Pick, Radio Mode, Smart Playlist rules/sort, Ambient Mixer, folders and playlist sort are not all surfaced as equivalent v5 user-facing features in this snapshot. Their status must be decided from the v4.26 feature/data inventories and assigned to later work; do not assume that payload preservation equals feature migration.

## 6. Provider and playback boundary

| Capability | YouTube | NicoNico |
|---|---|---|
| Registered in ProviderManager | Yes | Yes |
| Initialization | Loads IFrame API and creates player | Throws a deliberate “実機検証待ち” error |
| Load track | Yes, validates 11-character ID | Not implemented |
| Play/pause/stop | Implemented via IFrame API | Not implemented |
| Current time/duration/seek | Implemented | Not implemented |
| Volume | Implemented | Not implemented |
| Actual browser verification | Not performed in this environment | Not performed; code explicitly unavailable |

The official YouTube IFrame API documents player readiness, state-change events, volume control, playback and error events. It also documents an `onAutoplayBlocked` event; the current provider mapping does not appear to handle that event explicitly. This is a candidate for playback-phase review, not a behavior change in this audit.

## 7. Findings to route to later work

| Finding | Evidence in current source | Suggested owner | Priority / note |
|---|---|---|---|
| NicoNico is a placeholder, not a working provider | `NicoNicoProvider.initialize()` always throws | Playback/provider implementation | Critical scope gap; do not describe it as playback-ready. |
| Saved volume may not be applied after provider initialization | `app.js` calls `playback.setVolume()` during startup, while `PlaybackManager.setVolume()` only forwards to an already active provider; YouTube `onReady` does not apply stored preference | Playback/provider implementation | Verify and fix in assigned playback work. Static behavior indicates a likely mismatch between slider preference and provider default. |
| `onAutoplayBlocked` is not explicitly mapped | YouTube provider maps state and error callbacks, but not autoplay-blocked callback | Playback/provider implementation | Review against official API and browser policy. |
| QueueStore appears unused | No runtime import reference found | Architecture/library review | Decide whether it is redundant, planned, or should become the shared queue abstraction. Do not delete during Phase 0. |
| Persistence is split across multiple owners | Direct localStorage use in stores and migration, plus StorageService | Architecture/data work | Review transaction boundaries, testability and quota/error behavior. |
| Startup and timer lifecycle lack teardown | App installs a repeating 500 ms interval; lifecycle module has no stop/dispose path | Architecture/performance work | Consider page lifecycle, repeated mount/test behavior and cleanup. |
| EventBus listener exceptions are not isolated | `emit()` calls listeners directly | Architecture/reliability work | Consider whether one listener should prevent subsequent listeners from running. |
| Migration preserves but does not fully import all legacy features | Broad payload copy plus selected preferences/collections import UI | Migration/library/features work | Build property-level migration matrix before implementation. |
| Service Worker activation deletes all caches with `eve-player-` prefix except current | `sw.js` cache cleanup predicate | PWA/release work | Confirm cache namespace/scope and v4.26 rollback/offline implications before final replacement. |
| `StorageService` is not the only persistence path | Preferences, collections and saved queues use direct localStorage | Architecture/data work | Consider one consistent storage adapter later. |

## 8. Test coverage map

Existing automated tests are grouped around migration, preferences, user-data normalization, catalog/library helpers, collection store, saved queues, playback manager, layout customization, navigation, player presentation, and settings UI source contracts. Foundation 32's test run passed 90/90.

Foundation 33 added three static audit contract tests; the full automated suite now passes **93/93**. The tests are predominantly Node unit tests and source/markup assertions. They do not prove:

- real YouTube API loading and playback in the user's browser;
- NicoNico playback;
- mobile touch behavior or responsive layout in real browsers;
- service worker installation/update/rollback on the deployed origin;
- end-to-end migration using the user's real v4.26 localStorage;
- complete feature parity with v4.26.

## 9. External technical references reviewed

- YouTube IFrame Player API reference: https://developers.google.com/youtube/iframe_api_reference — player initialization, events, volume, seeking and autoplay-blocked behavior.
- MDN Web Storage API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API — origin-scoped persistence and synchronous localStorage/sessionStorage operations.
- MDN CacheStorage.delete(): https://developer.mozilla.org/en-US/docs/Web/API/CacheStorage/delete — cache deletion semantics and examples for old-cache cleanup.
- MDN Service Worker API: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API — service worker lifecycle context.

These references are technical verification sources, not design mandates. Product and architecture decisions remain specific to EVE PLAYER.

## 10. Phase 0 status and next steps

**Phase 0 remains open. Foundation 33 does not complete the audit.**

Remaining audit work includes:

1. Compare every v4.26 feature and backup field against the v5 module/data model, with explicit `implemented / partial / absent / preserve-only / undecided / runtime-unverified` statuses.
2. Inspect all 31 prior Foundation snapshots for source-level additions and removals, not just README/change-log claims; Foundation 0 archive is still not located in the current Library set.
3. Trace every control and dynamically generated interaction to its handler and store operation.
4. Validate Service Worker asset coverage and cache-scope/rollback assumptions.
5. Expand test-to-feature traceability and identify high-risk untested behavior.
6. Revisit the overall phase structure after the inventory is sufficiently complete; phase count and order are not fixed.
7. Continue cross-domain reference research in each future phase, not only in Phase 0.

No existing application feature was deleted, merged, redesigned or behaviorally modified in Foundation 33.
