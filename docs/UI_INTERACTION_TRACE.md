# v5.00 UI Interaction Trace — Foundation 35

**Scope:** Phase 0 static source audit of user-facing controls and their event → operation → state/persistence paths.
**Baseline:** Foundation 34 source tree; build label updated to Foundation 35.
**Non-goal:** No product behavior, stored data, or UI behavior is changed in this audit.

## 1. Audit method and limits

The audit inspected `index.html`, `assets/js/app.js`, `assets/js/ui/library-ui.js`, `assets/js/ui/layout-customizer.js`, `assets/js/playback/playback-manager.js`, the provider implementations, and the persistence stores. Static selectors and event-listener source occurrences were counted mechanically; dynamic controls were traced to their render callbacks.

A source-level handler path proves only that a callback is wired in code. It does not prove browser interaction, provider behavior, persistence under quota/private-mode failures, screen-reader behavior, or mobile usability. The application was not run in a real browser during this Foundation.

## 2. Static inventory

| Item | Result |
|---|---:|
| HTML `id` attributes | 67 |
| Unique `$('#…')` selectors in `app.js` | 61 |
| Missing selector targets | 0 |
| IDs not selected by `$('#…')` | 6 |
| `app.js` `addEventListener` source occurrences | 66 |
| `library-ui.js` `addEventListener` source occurrences | 6 |
| `layout-customizer.js` `addEventListener` source occurrences | 3 |
| `createElement` source occurrences in `app.js` and `library-ui.js` | 89 |
| `innerHTML =` assignments in `app.js` and `library-ui.js` | 0 |

The six IDs not selected through the `$()` helper are five navigation/section anchors (`player`, `library`, `collection`, `history`, `preferences`) plus the YouTube player host and wrapper. The `library` ID is also used through `document.querySelector` in section layout and scroll actions; the YouTube host is passed to the provider by ID.

Listener occurrence counts are source counts, not runtime listener totals: render functions create listeners repeatedly as rows are rebuilt.

## 3. Static control → operation → state/persistence map

| UI group / control | Event path | Operation / state target | Persistence or output | Static status |
|---|---|---|---|---|
| Main navigation links | Native anchor navigation | Scrolls to `player`, `library`, `collection`, `history`, `preferences` | URL fragment only | Wired in HTML; browser behavior untested |
| Play/pause | click → `PlaybackManager.togglePlayPause()` | Active provider play/pause; if no provider, starts next track | Playback status events; play history only after provider reports playing | Wired; provider unverified |
| Stop | click → `PlaybackManager.stop()` | Provider stop, status `stopped` | Status event | Wired; provider unverified |
| Next | click → `PlaybackManager.playNext()` | Dequeue or choose next catalog track | Queue key and playback state | Wired; provider unverified |
| Shuffle | click → `setShuffle()` | `PlaybackManager.shuffleEnabled` | PreferencesStore playback settings | Wired |
| Repeat | click → cycle `off → all → one` | `PlaybackManager.repeatMode` | PreferencesStore playback settings | Wired |
| Seek slider | `input` previews elapsed time; `change` calls `seek()` | Active provider timeline | Provider only; not persisted | Wired; provider unverified |
| Volume slider | `input` calls `setVolume()`; `change` saves preference | Active provider volume | PreferencesStore playback volume | Wired, but pre-provider volume is not retained by PlaybackManager (see findings) |
| Search/category/sort | input/change → `refreshLibrary()` | Filters/sorts catalog and rerenders rows | In-memory `visibleTracks` only | Wired |
| List/card view | click → update `libraryView` and `aria-pressed` | Rerenders track list | In-memory only | Wired |
| Select visible / clear | click → selected ID Set update | Bulk-selection state | In-memory only | Wired |
| Bulk add to queue | click → resolve selected catalog tracks, repeated `enqueue()` | PlaybackManager queue | `eve_player_v5_queue` via PlaybackManager | Wired; repeated writes per track |
| Bulk add to playlist | click → choose destination → `CollectionStore.addTracks()` | Playlist membership | CollectionStore key | Wired |
| Track row checkbox | change callback from `renderTrackList()` | Selected ID Set | In-memory only | Dynamic callback wired |
| Track row play/details/queue/favorite/playlist | callbacks supplied by `trackActions()` | PlaybackManager / details panel / CollectionStore | Queue or collection storage as applicable | Dynamic callbacks wired |
| Queue play/remove/move | callbacks supplied by `queueRender()` | PlaybackManager queue/current track | `eve_player_v5_queue` | Dynamic callbacks wired |
| Clear queue | click → `clearQueue()` | PlaybackManager queue | `eve_player_v5_queue` | Wired |
| Save current queue | click → prompt → `SavedQueueStore.save()` | Saved queue list | SavedQueueStore key | Wired |
| Saved queue restore/append | generated buttons → `replaceQueue()` / `enqueueMany()` | PlaybackManager queue | `eve_player_v5_queue` | Dynamic callbacks wired |
| Saved queue rename/delete | generated buttons → `rename()` / `delete()` | SavedQueueStore | SavedQueueStore key | Dynamic callbacks wired |
| Favorite row play/add/remove | generated buttons → play/enqueue/toggleFavorite | PlaybackManager / CollectionStore | Queue and collection storage | Dynamic callbacks wired; legacy-only favorites are read-only until imported |
| Playlist create/rename/delete/duplicate/reorder | generated/static buttons → CollectionStore methods | Playlist collection | CollectionStore key | Dynamic callbacks wired |
| Playlist play/add all/save as queue | generated buttons → PlaybackManager / SavedQueueStore | Queue and saved queues | Queue and saved queue keys | Dynamic callbacks wired |
| Playlist compare | generated button → `comparePlaylists()` | Comparison report inserted into DOM | No persistence | Dynamic callback wired |
| Playlist item select/reorder/play/remove | generated controls → CollectionStore / PlaybackManager | Playlist track IDs/current track | CollectionStore / playback | Dynamic callbacks wired |
| Playlist bulk actions | generated controls → removeTracks/addFavorites/saveTrackIds/moveTracks | Playlist and favorites/saved queues | CollectionStore / SavedQueueStore | Dynamic callbacks wired |
| Collection export/import | click/change → JSON Blob or `CollectionStore.importData()` | Collection data | Download / CollectionStore key | Wired; export is collections-only, not full-app backup |
| Legacy collection import | click → `readMigratedUserData()` → confirm → `importLegacyData()` | New favorites/playlists | CollectionStore key; legacy source remains | Wired; manual action |
| Theme/layout | change → `applyTheme()` / `applyLayout()` | CSS custom properties and body datasets | PreferencesStore appearance | Wired |
| Reset appearance | click → default theme/layout | CSS custom properties and body datasets | PreferencesStore appearance | Wired |
| Section visibility/order | generated checkbox/buttons → `saveSectionLayout()` | DOM order and `hidden` state | PreferencesStore appearance.sections | Dynamic callbacks wired |
| Reset section layout | click → default section configuration | DOM order and visibility | PreferencesStore appearance.sections | Wired |
| Legacy preferences import | click → `PreferencesStore.importLegacy()` | Theme/playback preference state | PreferencesStore; old source remains | Wired; manual action |
| Migration detection/validation | startup → inspect/build/validate | Migration status and candidate | Read-only until user confirms | Wired |
| Run migration | click → confirm → `applyMigration()` | Writes v5 migration payload and backup | localStorage snapshot + v5 migration keys | Wired; reload required |
| History/statistics display | EventBus events → render functions | DOM summary/list | PlaybackManager history/stats keys | Wired for new v5 records; legacy data not mapped |
| Listening-time/timeline refresh | 500ms interval | Provider time + listening seconds | Stats key while playing | Wired, but timer has no teardown lifecycle |

## 4. Confirmed gaps and risks to route to later phases

| ID | Finding | Evidence / consequence | Suggested owner | Phase 0 disposition |
|---|---|---|---|---|
| UI-01 | Saved volume is not retained by PlaybackManager before provider initialization | Startup calls `playback.setVolume()` before a provider exists; `setVolume()` only forwards to `currentProvider`. YouTube `onReady` does not reapply saved volume. Adjusting the slider before first playback has the same issue. | Playback/provider integration | Fix later; no code change here |
| UI-02 | YouTube asynchronous error callback does not update PlaybackManager status | Provider `onError` callback updates the message and emits an event, but it does not call `onProviderState('error')`; an asynchronous error after `loadTrack()` may leave status inconsistent with the visible error. | Playback/provider reliability | Reproduce and decide later |
| UI-03 | Listening-time and timeline interval has no teardown | `setInterval(..., 500)` is not stored and `core/lifecycle.js` has no stop/dispose path. Reinitialization or future navigation could create duplicate timers. | Lifecycle/performance | Design later |
| UI-04 | Bulk queue action persists once per selected track | UI loops over `enqueue()` despite `enqueueMany()` existing; large selections trigger repeated queue writes/events. | Library/playback integration | Optimize later if profiling supports it |
| UI-05 | Collection backup labels can imply a full application backup | Export/import only calls `CollectionStore.exportData()` / `importData()`; it does not include playback history, settings, stats, or migration payload. | Data/backup design | Clarify UX and define backup scope later |
| UI-06 | Legacy-only favorites cannot be removed from the read-only legacy view | A remove button appears only when `collections.isFavorite(track.id)` is true. Legacy favorites remain visible until manually imported. | Migration/collections | Decide desired recovery controls later |
| UI-07 | Some control flows rely on `prompt()` / `confirm()` | Playlist destination, rename, compare, and destructive actions use native dialogs. Functionally wired, but mobile/accessibility/UX quality is not established. | UX/accessibility | Evaluate alternatives later |
| UI-08 | Provider-specific timeline polling is hard-coded to YouTube | The 500ms update loop returns unless `currentProvider.name === 'youtube'`; NicoNico is a placeholder today, but a future provider needs a common timeline contract. | Provider architecture | Route to provider phase |
| UI-09 | `StorageService` is not the only persistence boundary | PlaybackManager can use StorageService, while CollectionStore/SavedQueueStore are instantiated with `globalThis.localStorage` directly and PreferencesStore owns another path. | Data architecture | Evaluate unified boundary later |

## 5. Security / DOM construction notes

- The inspected UI renderers create elements and assign `textContent`; no `innerHTML =` assignment was found in the three UI orchestration/render files.
- Track and playlist labels are inserted as text rather than interpreted markup in the inspected paths.
- The collection export creates an object URL and immediately revokes it after triggering the anchor click. Whether this timing behaves consistently across target browsers remains a browser acceptance item.
- The audit did not perform dynamic DOM fuzzing, CSP testing, dependency scanning, or browser security testing.

## 6. Phase 0 next tasks

1. Compare v4.26's actual controls and event paths against this v5 map, including controls hidden behind menus and mobile-specific interactions.
2. Trace each v4 backup field through import → normalized representation → UI/store → export, including loss and unresolved IDs.
3. Add browser acceptance cases for provider errors, volume-before-first-play, queue operations, and collection import/export.
4. Review whether native prompts, collection-only backup labels, and legacy read-only views meet the intended v5 product direction.

**Phase 0 remains OPEN.** This document is an implementation trace, not a product acceptance report.
