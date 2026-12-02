EVE PLAYER v3.6

Contents:
- index.html
- data/songs.json

Update:
1. Upload index.html and data/songs.json to the GitHub repository, keeping the data folder.
2. Commit/push the changes.
3. Vercel will redeploy automatically (or redeploy manually).

Playback settings:
- Repeat OFF / repeat current track once / repeat current track infinitely.
- Shuffle ON/OFF.
- Shuffle ON creates a preview of up to 10 upcoming tracks in the queue.
- Shuffle OFF removes auto-generated preview entries and continues in library order.
- Volume control and playback speed control (YouTube support; NicoNico may not support remote control).

Queue controls:
- Touch devices: swipe a queue item left far enough to remove it.
- Desktop: drag and drop a queue item to change its order.
- Up/down buttons and the remove button are also available.

Settings and queue are saved in browser localStorage. Settings are included in JSON backup.


Song management (v3.6):
- Open a song's detail page and choose "曲情報を編集" to change its title and category.
- Video ID and platform are fixed; add a different video as a separate track to change the source.
- Adding an already registered video is blocked. Duplicate entries with the same platform and video ID are also cleaned up when the library loads; different video IDs/versions remain separate.
- Edited titles/categories are saved in browser localStorage and included in the existing data backup.


Playback error help (v3.7):
- YouTube error codes show a likely cause and a suggested check.
- NicoNico playback errors show common checks (availability, account/age restrictions, and embedding).
- On a playback error, the player offers manual retry and skip controls. For ordinary video errors, it automatically skips after about 6 seconds if no action is taken.
- YouTube API load errors can be retried manually.
- These explanations are guidance; the exact cause can vary by video, browser, and platform.
