# Changelog

## v5.00 Foundation 2
- Added explicit v4.26 data import action.
- Added a versioned v5 user-data envelope.
- Added stricter container and track-ID validation.
- Kept all legacy v4.26 keys read-only and preserved them after import.
- Added confirmation before replacing existing v5 data.
- Expanded runtime acceptance checklist.
- Playback providers remain placeholders; no full player functionality is claimed.


## Foundation 3
- Implemented provider base contract and provider manager lifecycle.
- Added YouTube IFrame API adapter with autoplay-blocked and error events.
- Added provisional NicoNico iframe/postMessage adapter with origin/source checks.
- Implemented playback manager with queue priority, repeat, shuffle cycle, and bounded error skip.
- Added Node.js unit tests and npm test script.
