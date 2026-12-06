# EVE PLAYER v5.00 — Foundation 8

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
