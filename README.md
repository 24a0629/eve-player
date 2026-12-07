# EVE PLAYER v5.00 — Foundation 23

開発用の基盤版です。公開中のv4.26を直接上書きせず、別環境で確認してください。

## Foundation 8
- v4.26の保存データを読み取り専用で検査
- データ候補の構造検証（曲ID重複、配列・オブジェクト形式など）
- 明示操作による移行。移行前の全レガシーキーをバックアップ
- 新しい保存領域に既存データがある場合は上書き拒否
- 書き込み失敗時は新規保存キーをロールバック
- 旧データは削除・書き換えしない

## 移行の確認
1. v4.26のデータが入った検証用ブラウザプロファイルで開く
2. 「データ移行ステータス」で検証結果を確認
3. 問題がなければ「バックアップして移行」を手動実行
4. 完了表示後にページを再読み込み

移行処理は実ブラウザの既存v4.26データをこの環境から確認していません。実データでの移行前に、ブラウザのサイトデータを別途バックアップしてください。

## 開発テスト
```bash
npm test
```

## 注意
- YouTube再生を中心とした開発基盤です。NicoNicoは未検証です。
- ブラウザ実再生・実データ移行のE2Eテストは未実施です。
- `data/songs.json` は279曲のままです。


## Foundation 9
- Displays migrated v4.26 favorites and playlists after matching track IDs against the current catalog.
- Reports unmatched IDs while keeping the original migrated data and legacy storage untouched.
- This is a read-only restoration view; editing/saving legacy collections is not yet enabled.


## Foundation 10
- お気に入りの追加・解除とプレイリストの作成・名前変更・削除・曲の追加削除を実装。
- コレクションは `eve_player_v5_collections` に保存し、v4.26移行データとは別領域で保持。
- JSON形式のバックアップ出力・検証付き読み込みに対応。読み込み前の形式検証に失敗した場合は現在データを維持。
- 旧v4.26コレクションは引き続き読み取り表示。新規コレクションへ自動統合はしない。


## Foundation 11
- 旧v4.26のお気に入り・プレイリストを新コレクションへ明示操作で統合。
- 既存の新コレクションは維持し、同一プレイリストIDは曲IDを重複なく統合。
- 未照合の曲IDも保持し、あとから曲データが復旧した場合に再照合可能。
- 旧プレイリストは取り込み前も読み取り専用で表示。旧保存キーは変更・削除しない。
- 取り込みは繰り返しても重複しない。JSONバックアップ読込の検証も強化。


## Foundation 12
- 設定保存の基盤を追加（再生音量・リピート・シャッフル）
- 旧v4.26設定の明示的な取り込み（元データは保持）
- 未知の旧設定項目を捨てずに保持。テーマの実際の描画反映は後続段階


## Foundation 13
- 4種類のカラーテーマ（Midnight / Ocean / Ember / Paper）を実装。
- CSSカスタムプロパティで色を一元管理し、選択テーマをブラウザに保存。
- 起動時に保存テーマを復元し、メタテーマカラーも同期。
- 旧テーマ値は取り込み時に保持するが、異なる旧形式を勝手に新テーマへ変換しない。


## Foundation 14
- カラーテーマと独立した3種類のレイアウトプリセットを追加（Balanced / Compact / Visual）。
- レイアウト選択を設定として保存し、次回起動時に復元。
- 画面幅に応じたレスポンシブ調整を維持し、機能や曲データはレイアウトで削除しない。
- テーマとレイアウトは別々に変更・保存できる。


## Foundation 16
- 設定画面から5つの主要セクションの表示・非表示と順序をカスタマイズできます。
- 設定は `eve_player_v5_preferences` に保存され、再起動後も復元されます。
- プレイヤー本体・ヘッダーは常時表示です。


### Foundation 17 UI navigation
The main navigation provides direct access to Playback, Library, Collections, History, and Preferences. It remains visible while scrolling, supports keyboard focus, adapts to narrow screens with horizontal scrolling, and respects reduced-motion preferences.


## Foundation 18
- Refreshed the now-playing area with responsive artwork, title/status hierarchy, accessible playback controls, and clearer timeline/volume layout.
- YouTube thumbnails are requested only for IDs matching the 11-character YouTube ID format; failed thumbnail loads fall back to an abstract EVE artwork tile.
- Desktop and mobile layouts adapt independently.
- Browser runtime and live provider playback still require manual acceptance testing.

## Foundation 19
The library now supports category filtering, title/category sorting, list/card views, and lazy YouTube thumbnail previews. The selected view lasts for the current page session; it is not yet persisted. Browser runtime verification is still required.


## Foundation 21
- ライブラリ内で再生中の曲を強調表示
- 複数曲選択、表示中の曲の一括選択・解除
- 選択した複数曲をNEXT UPへまとめて追加
- 曲ID・カテゴリ・配信元を確認できる詳細パネル
- 既存の279曲データは変更なし
- ブラウザ実動作・YouTube/NicoNicoの実再生は別途確認が必要
