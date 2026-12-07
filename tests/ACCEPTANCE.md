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
