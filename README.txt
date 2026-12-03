EVE PLAYER v4.1

【内容】
- index.html : プレイヤー本体
- data/songs.json : 初期楽曲データ
- manifest.webmanifest / sw.js / icons : PWA・オフライン用シェル

【v4.1 追加機能】
- キーボードショートカット：Spaceで再生/一時停止、←で前の曲、→で次の曲
- 入力欄・検索欄・ボタンなどの操作中はショートカットを抑制し、文字入力や画面操作を妨げない設計

【主な機能】
- ミニプレイヤーに「前の曲」「拡大表示」を追加
- Spotify風の拡大Now Playing画面
- YouTube曲では動画サムネイルをジャケット風に表示
- Media Session API対応ブラウザで、OS/ブラウザのメディア操作に曲情報と再生操作を連携
- PWAとしてインストール可能な構成と、アプリ本体・楽曲JSONのキャッシュ

【重要な制限】
- YouTube / ニコニコ動画の埋め込みプレイヤーを使うため、ブラウザやOSがバックグラウンド再生を止める場合があります。
- 別タブ・別サイトを見ながらの再生は、ブラウザが許可する範囲で動作します。
- ブラウザやタブを完全に終了した後も音楽を再生し続けることは保証できません。PWA化やMedia Session APIでも、この制限は回避できません。
- オフラインキャッシュはアプリ画面と楽曲データが対象です。動画・音声そのものはキャッシュしません。

【公開】
従来どおり、GitHubにファイル一式を配置し、Vercelからデプロイしてください。
PWA・Service WorkerはHTTPS環境（またはlocalhost）で動作します。


EVE PLAYER v4.2
- Added sleep timer: stop after 5–120 minutes or at the end of the current track.
- Timer is temporary and is cleared when the page is reloaded.
- Existing library, playlists, favorites, queue, playback settings, and PWA files are preserved.


EVE PLAYER v4.4
- Manual queue playback is kept separate from the shuffle cycle.
- Tracks played from the manual queue do not count as played in the current shuffle cycle.
- Directly selected tracks continue to count as played; previous/replay behavior remains unchanged.
- Existing songs.json and other project files are preserved.
