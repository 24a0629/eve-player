# Foundation 2 acceptance checklist

## Static checks
- [ ] All JavaScript modules pass `node --check`.
- [ ] `songs.json` parses and contains 279 tracks.
- [ ] Every legacy key is read-only during inspection.
- [ ] Invalid JSON or duplicate/invalid track IDs block migration.
- [ ] Migration button is only shown when legacy data is found and valid.
- [ ] Migration requires explicit confirmation.
- [ ] Migration stores one versioned envelope and never deletes v4.26 keys.
- [ ] Existing v5 data requires explicit overwrite confirmation.
- [ ] YouTube and NicoNico adapters still clearly report not implemented.

## Browser runtime checks (not yet performed)
- [ ] Serve over HTTP(S), load app and verify 279 tracks.
- [ ] Use a disposable browser profile with representative v4.26 localStorage data.
- [ ] Confirm inspection does not mutate any legacy key byte-for-byte.
- [ ] Confirm canceling either confirmation leaves v5 data unchanged.
- [ ] Confirm successful import creates `eve_player_v5_user_data` and schema version.
- [ ] Confirm reload detects already imported data and handles overwrite safely.
- [ ] Test quota/storage errors and confirm legacy keys remain intact.
