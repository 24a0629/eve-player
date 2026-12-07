# v4.26 保存データ・バックアップスキーマ調査

**対象:** `EVE_PLAYER_v4.26/assets/js/app.js` と `EVE_PLAYER_v4.26/index.html`  
**調査:** Foundation 32 / 2026-12-07  
**注意:** 実ユーザーのLocal Storage値を読み取ったものではない。配布ソースから保存キーと期待されるデータ形状を調べたもの。

## 1. Local Storageキー（19件）

| キー | ソース上の形状 | ソースから確認できた内容 |
|---|---|---|
| `eve_player_v2_tracks` | 配列 | ユーザー追加曲を含む曲データ。要素の最低条件は `id` / `title` が文字列。 |
| `eve_player_v2_history` | 配列 | 再生履歴。要素に `id` を持つ。旧実装では最大20件を保存。 |
| `eve_player_v2_theme` | 文字列 | 旧テーマ色。v4.26ではHEXカラー文字列。 |
| `eve_player_v2_favorites` | 文字列配列 | お気に入りの曲ID。 |
| `eve_player_v2_playlists` | オブジェクト配列 | `id` / `name` / `trackIds` を持つ。説明文は最大500文字。 |
| `eve_player_v2_queue` | オブジェクト配列 | NEXT UP。要素は `id` / `title` を持つ。 |
| `eve_player_v4_saved_queues` | オブジェクト配列 | 保存キュー。`id` / `name` / `tracks` を持ち、各曲は `id` / `title` を持つ。 |
| `eve_player_v3_settings` | オブジェクト | 自動次曲、リピート、音量、再生速度、フェード等の設定。 |
| `eve_player_v3_playback` | オブジェクト | 前回選択した曲の`id` / `title` / `platform` / `savedAt`。音量・リピート・シャッフル等の設定は`eve_player_v3_settings`に保存。 |
| `eve_player_v4_track_notes` | オブジェクト | 曲IDをキーとするメモ文字列。値は最大2000文字。 |
| `eve_player_v415_listening_stats` | オブジェクト | `tracks` を持ち、曲ごとの再生回数・再生秒数・最終再生日・日別回数を保存。 |
| `eve_player_v416_daily_pick` | オブジェクトまたはnull | `id` と `date`（YYYY-MM-DD）を持つ今日の1曲。 |
| `eve_player_v418_radio` | オブジェクト | `active` / `mood` / `seedId` / `order` / `played`。 |
| `eve_player_v420_smart_rules` | 配列 | カスタムSmart Playlistルール。`id` / `name` / `logic` / `conditions`。 |
| `eve_player_v422_smart_sort` | 文字列 | Smart Playlistの並び替え方式。 |
| `eve_player_v426_ambient` | オブジェクトまたはnull | `enabled` / `sounds` / `presets`。rain/ocean/fire/windの各音量とON/OFF。 |
| `eve_player_v414_folders` | 配列 | プレイリストフォルダ。`id` / `name` / `parentId`。 |
| `eve_player_v4_playlist_sort` | 文字列 | プレイリスト一覧の並び替え方式。manual/name/created/updated。 |
| `eve_player_v23_niconico_migrated` | 文字列 | NicoNicoカタログ追加の一度きり移行フラグ（`true`等）。 |

`STORAGE`定数に15キーがあり、Ambient、folders、playlist sort、NicoNico移行フラグが別定義される。合計19キー。Foundation 31の`LEGACY_KEYS`は19件をマッピングしているが、マッピングがあることは意味的な変換・復元機能が完成していることを意味しない。

## 2. JSONバックアップのトップレベル

`exportBackup()`が生成するオブジェクト:

- `app`: 固定値 `EVE PLAYER`
- `formatVersion`: `1`
- `exportedAt`: ISO日時文字列
- `data`: 下記17項目

| `data`項目 | 内容・確認点 |
|---|---|
| `tracks` | 曲データ。nullまたはid/titleを持つ配列 |
| `history` | 再生履歴配列 |
| `theme` | HEXカラー文字列 |
| `favorites` | 曲ID配列 |
| `playlists` | id/name/trackIds、descriptionは任意・500文字以内 |
| `folders` | id/name/parentIdを持つフォルダ配列 |
| `playlistSortMode` | manual/name/created/updated |
| `queue` | id/titleを持つキュー要素配列 |
| `savedQueues` | id/name/tracksを持つ保存キュー配列 |
| `settings` | `autoNextEnabled`（boolean）、`repeatMode`（off/once/infinite、旧値oneも読み替え）、`shuffleEnabled`（boolean）、`volumeLevel`（0〜100）、`playbackSpeed`（0.75/1/1.25/1.5/2）、`fadeTransitionEnabled`（boolean）、`fadeDurationSeconds`（3/5/8） |
| `playback` | `{id, title, platform, savedAt}`。前回再生曲の復元に使用 |
| `notes` | 曲IDをキーとする文字列メモ（最大2000文字） |
| `statistics` | `tracks`オブジェクト。曲ごとに`playCount` / `totalSeconds` / `lastPlayed` / `days`を保持 |
| `dailyPick` | nullまたはid/date |
| `radio` | `active` / `mood` / `seedId` / `order` / `played`。moodはall/energy/chill/dream/intense/favorites |
| `smartRules` | `id` / `name`（40文字以内）/ `logic`（all/any）/ 1〜2個のconditions。条件はfavorite/playCount/platform/category/none等 |
| `ambient` | `enabled`、rain/ocean/fire/wind各`on`/`volume`（0〜100）、最大20プリセット |

### 主要なネスト構造（ソース上の保存処理から確認）

- `playlists[]`: `id`, `name`, `trackIds[]`に加え、`description`, `folderId`, `pinned`, `createdAt`, `updatedAt`等を利用。
- `folders[]`: `id`, `name`, `parentId`。
- `savedQueues[]`: `id`, `name`, `tracks[]`。各trackは最低限`id`, `title`を持つ。
- `history[]`: `id`, `title`, `platform`。最新20件を保持。
- `notes`: `{ "platform:trackId": "note text" }`形式で曲ごとのメモを保存。
- `statistics.tracks[trackId]`: `playCount`, `totalSeconds`, `lastPlayed`, `days`。
- `smartRules[]`: `id`, `name`, `logic`, `conditions`, `order`, `createdAt`, `pinned`等。
- `ambient.sounds`: `rain`, `ocean`, `fire`, `wind`の各項目に`on`と`volume`。プリセットは`id`, `name`, `enabled`, `sounds`を持つ。

## 3. `validateBackup()`で確認している制約

- `app` / `formatVersion` / `data`の外枠を確認。
- 曲・履歴・お気に入り・フォルダ・プレイリスト・キュー・保存キューの配列と最低限の要素型を確認。
- プレイリスト説明文の長さ、フォルダ親ID、ソート方式を確認。
- 設定の自動次曲フラグとrepeat mode、テーマのHEX形式を確認。
- 統計、Smart Playlist条件、Radio Mode状態、Daily Pick日付、Ambient Mixerの音量範囲とプリセット数、メモ文字数を確認。
- 読み込みは2MB上限。復元前にユーザー確認を行い、対応する保存キーへ書き込み後に再読み込みする。

## 4. 監査上の重要な区別

1. **キー検出**：v4.26にどの保存キーがあるか。
2. **スナップショット保持**：元の値を破壊せずv5側に保存できるか。
3. **意味的変換**：旧データをv5の各ストアのモデルに変換できるか。
4. **画面上の利用**：変換後のデータをUIで表示・編集できるか。
5. **復旧**：失敗時にユーザーが元データへ戻せるか。

Foundation 31で19キーの対応表が存在するのは主に1〜2の範囲。全19キーの意味的変換・画面利用・復旧が完了したという意味ではない。

## 5. 次の担当Phase案

| 作業 | 担当Phase案 |
|---|---|
| 保存領域の責任分離、移行の境界、バックアップ設計 | Phase 1 |
| 各ドメインデータの変換・整合性・復元機能 | Phase 1/2 |
| 旧画面機能を残すか・置き換えるかの判断 | Phase 2〜5の各機能担当 |
| 実データの移行リハーサルと切り戻し | Phase 6 |

**Phase 0では移行コードや機能を無理に完成させない。** 必要な変換項目とリスクを記録し、担当Phaseで実装する。
