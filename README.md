# EVE PLAYER v5.00 — Foundation 6

## 内容
YouTube再生接続、楽曲検索、NEXT UP、再生・一時停止・停止、次曲、再生時間、シーク、音量、シャッフル、リピートを含む開発基盤です。

## 起動
ES Modulesとfetchを使用するため、`index.html`を直接`file://`で開かず、ローカルHTTPサーバーまたはHTTPSで配信してください。例：`python -m http.server 8000` をこのフォルダで実行し、`http://localhost:8000`を開きます。

YouTube IFrame Player APIはネット接続が必要です。自動再生はブラウザのポリシーで制限される場合があります。ニコニコ動画はこの版では再生未対応です。

## 注意
この版は開発用Foundationです。v4.26の全機能移行・保存データ完全移行・ニコニコ再生・ブラウザ実機テストは未完了です。公開中のv4.26を上書きしないでください。
