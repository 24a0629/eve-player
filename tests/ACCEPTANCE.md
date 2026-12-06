# Foundation acceptance checklist

- [ ] App loads over HTTP(S) using ES modules.
- [ ] `songs.json` loads and reports the expected 279 entries.
- [ ] Legacy v4.26 keys are detected without modification.
- [ ] Invalid legacy JSON is reported without modification.
- [ ] A fresh browser profile starts without legacy data.
- [ ] Service Worker only deletes caches whose names start with `eve-player-`.
- [ ] YouTube adapter clearly reports not implemented.
- [ ] NicoNico adapter clearly reports not implemented.
- [ ] No claim of full player functionality is shown.
