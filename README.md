# EVE PLAYER v5.00 — Foundation 2

This build adds an explicit, conservative v4.26 data-import step. It is still a foundation build, not a complete music player.

## Included
- ES module app structure
- Centralized storage service
- v4.26 legacy key inspection and validation
- Explicit user-triggered import into a versioned v5 envelope
- Original v4.26 localStorage keys are never overwritten or deleted
- Existing 279-track `songs.json`
- YouTube and NicoNico provider placeholders (playback is not implemented)

## Data safety
The app first inspects legacy data without modifying it. Import is only possible when the detected data passes the current validation checks. The user must confirm the import. Existing v5 data requires a separate overwrite confirmation. Imported data is stored as one JSON envelope in `eve_player_v5_user_data`; legacy keys remain untouched.

This is a conservative preservation import, not yet a full semantic conversion of every v4.26 data structure into normalized v5 domain models. That conversion will be implemented only after each legacy field schema is verified.

## Run
Serve the folder over HTTP(S); do not open `index.html` with `file://`. Browser runtime tests are still required.

## Not implemented
- YouTube / NicoNico playback
- Full queue and shuffle engine
- Full normalized v5 data model
- Automated backup export / restore
- Full browser and mobile runtime validation

Do not replace the deployed v4.26 site with this build.


## Foundation 3 — Provider / Playback core
- Added a common provider contract and provider capability declarations.
- Added a YouTube IFrame API adapter (requires browser/API runtime verification).
- Added an isolated NicoNico iframe adapter; command/message compatibility remains provisional and must be tested against live embeds.
- Added deterministic playback selection, manual queue priority, repeat modes, shuffle-cycle handling, and bounded error-skip attempts.
- Run unit tests with `npm test` (Node.js required).
- This build is still an engine foundation, not a finished player UI.
