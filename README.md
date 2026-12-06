# EVE PLAYER v5.00 — Foundation 5

Foundation 5 connects the library UI and playback manager to the YouTube IFrame Player API.

## Implemented
- 279-track catalog retained from v4.26
- Search, play-now, queue add/remove/clear
- YouTube IFrame API adapter with state/error callbacks
- Play/pause, next, stop controls
- End-of-track queue/next handling
- Responsive player area

## Not implemented / not verified
- NicoNico playback: adapter intentionally reports unsupported pending current real-device protocol verification
- Complete v4.26 data migration
- Shuffle/repeat UI and full policy integration
- Browser autoplay and embed permission behavior across all videos
- Browser runtime verification in this build environment

## Run locally
Serve over HTTP, not file://:
```bash
python -m http.server 8000
```
Open http://localhost:8000. Internet access is required for YouTube IFrame API.

Do not replace the live v4.26 deployment.
