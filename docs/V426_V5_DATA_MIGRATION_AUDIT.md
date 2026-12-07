# v4.26 → v5.00 保存データ移行・フィールド監査 — Foundation 37

**位置づけ:** Phase 0 / 静的ソース監査とNode.js再現テスト。ブラウザ実機・ユーザー実データの受入ではない。  
**比較対象:** `EVE_PLAYER_v4.26.zip` の `assets/js/app.js`、Foundation 36時点のv5.00コード。  
**変更方針:** 製品の移行・保存・再生ロジックは変更しない。問題と担当Phaseを記録する。

## 1. 今回の重要結論

1. **旧設定の実データ形状とv5の設定取込ロジックが一致していない。** v4.26の`settings`は`volumeLevel`、`repeatMode`、`shuffleEnabled`、`playbackSpeed`、`fadeTransitionEnabled`等を持つ。一方、`PreferencesStore.importLegacy()`は主に`settings.volume`、`playback.volume`、`playback.repeatMode`、`playback.shuffleEnabled`を参照する。v4.26の`playback`は前回再生曲の`{id,title,platform,savedAt}`であり、再生設定オブジェクトではない。実データ形状では音量・リピート・シャッフルが新しい設定値へ適用されず、旧設定オブジェクトが`legacySettings`に残るだけとなる。
2. **履歴・統計・保存キューは形状が異なり、直接コピーでは移行できない。** 旧履歴は曲ID中心の配列、v5履歴は`{track,playedAt}`。旧統計の曲別値はオブジェクト、v5は数値カウントを使う。旧保存キューは`tracks[]`、v5保存キューは`trackIds[]`を読む。
3. **移行候補に格納しただけでは、v5の各Storeへ反映されない。** `applyMigration()`は`user_data`・schema marker・旧キーのスナップショットを保存する。履歴・統計・キュー・保存キュー・メモ等を各ランタイムStoreへ配布する一括変換は確認できない。
4. **バックアップスキーマで許される`null`とLocal Storageスキャナーの型検査に差がある。** v4.26のJSONバックアップは`tracks`・`playback`・`dailyPick`・`ambient`の`null`を許容する。一方、同名キーに文字列`"null"`が存在する場合、v5スキャナーは配列またはオブジェクトを要求してエラーにする。ただしv4.26の通常のバックアップ復元は`null`値のキーを削除するため、通常保存経路ではキー不在として表れる。これは異常・外部生成データに対するエッジケースとして記録し、通常ユーザーデータで必ず発生するとは断定しない。
5. **移行前バックアップとユーザー向け復元は別の機能。** 現行の移行処理は旧キーのスナップショットを作成し、旧キーも残すが、スナップショットからユーザーが復旧する画面・操作経路は確認できない。

## 2. 旧バックアップ17項目のフィールド単位マッピング

| 旧`data`項目 | v4.26実形状・保存先 | v5.00の受け皿/処理 | 欠落・変換上の課題 | 状態 |
|---|---|---|---|---|
| `tracks` | 曲オブジェクト配列。最低`id`,`title`。旧キー`v2_tracks` | `userData.tracks`に保持 | 現行Catalogへ統合されず、追加曲としての編集・重複処理も未確認 | 保持のみ |
| `history` | `{id,title,platform}`等の配列。最大20件 | `userData.history`に保持 | v5は`{track:{id,title},playedAt}`。時刻・platformを含む変換処理なし | 保持のみ |
| `theme` | HEX文字列 | `userData.theme`、`rawTheme`/`legacyTheme` | v5は`midnight/ocean/ember/paper`のテーマID。HEX→テーマ移行なし | 値保持のみ |
| `favorites` | 曲ID文字列配列 | `userData.favorites`。正規化表示・`CollectionStore.importLegacyData()`の手動取込 | 未照合IDの表示/保持は可能だが、移行時の自動Store反映ではない | 部分実装 |
| `playlists` | `{id,name,trackIds,description,...}`配列 | `userData.playlists`。正規化表示・手動取込 | `description`,`folderId`,`pinned`,`createdAt`,`updatedAt`等の属性がStore取込で落ちる | 部分実装 |
| `folders` | `{id,name,parentId}`配列 | `userData.folders` | v5フォルダStore/UIなし | 保持のみ |
| `playlistSortMode` | `manual/name/created/updated`文字列 | `userData.playlistSort` | v5コレクション表示への適用なし | 保持のみ |
| `queue` | `{id,title}`配列 | `userData.queue` | v5はPlaybackManagerのCatalog track objectを使う。旧キューからの変換・投入なし | 保持のみ |
| `savedQueues` | `{id,name,tracks:[{id,title}]}`配列 | `userData.savedQueues` | v5 `SavedQueueStore`は別キーを読み、`trackIds[]`形式を要求。旧キー・旧形状からの変換なし | 保持のみ |
| `settings` | `autoNextEnabled`,`repeatMode`,`shuffleEnabled`,`volumeLevel`,`playbackSpeed`,`fadeTransitionEnabled`,`fadeDurationSeconds` | `userData.settings`。手動で`PreferencesStore.importLegacy()` | **フィールド名/所在の不一致。** `volumeLevel`を読まず`volume`を参照。repeat/shuffleは`settings`でなく`playback`側を参照。速度/フェード/自動次曲も新設定へ変換されない | 部分実装・不整合 |
| `playback` | `{id,title,platform,savedAt}`（前回再生曲） | `userData.playback`、`rawPlayback` | v5の前回曲復元処理へ結び付ける経路なし。設定値の入れ物として扱うのも誤り | 保持のみ |
| `notes` | 曲IDをキーとするメモ文字列オブジェクト | `userData.notes` | v5メモUI/Storeなし。platform付きIDの対応も未設計 | 保持のみ |
| `statistics` | `{tracks:{id:{playCount,totalSeconds,lastPlayed,days}}}` | `userData.statistics`、`rawStatistics` | v5は総再生数/総秒数と曲別数値を使う。日別・最終再生日・曲別秒数の変換なし | 保持のみ |
| `dailyPick` | `null`または`{id,date}` | `userData.dailyPick` | v5機能/Storeなし。nullは通常Local Storageではキー不在になるが、文字列`"null"`ならスキャナーが拒否 | 保持のみ・エッジケース |
| `radio` | `{active,mood,seedId,order,played}` | `userData.radio` | v5 Radio Modeの再開/操作ロジックなし | 保持のみ |
| `smartRules` | 条件付きルール配列 | `userData.smartRules` | v5 Smart Playlist評価・編集UIなし。条件値/曲IDの整合性検査も移行段階では不十分 | 保持のみ |
| `ambient` | `null`または`{enabled,sounds,presets}` | `userData.ambient` | v5 Ambient Mixerなし。null文字列の型検査エッジケースあり | 保持のみ・エッジケース |

> `smartSort`と`niconicoMigration`は旧Local Storageキーとして19キーのスナップショット対象に含まれるが、17個のJSONバックアップ`data`項目には含まれない。両者とも移行ペイロード内に保持されるだけで、v5機能への適用は確認できない。

## 3. 再現確認した具体的な不整合

### 3.1 設定の所在・フィールド名不一致

v4.26の`saveSettings()`は設定を`eve_player_v3_settings`へ保存する。代表的な値は次のとおり。

```js
{
  autoNextEnabled: true,
  repeatMode: "off",
  shuffleEnabled: true,
  volumeLevel: 37,
  playbackSpeed: 1.25,
  fadeTransitionEnabled: true,
  fadeDurationSeconds: 5
}
```

v4.26の`eve_player_v3_playback`は最後に再生した曲の`id/title/platform/savedAt`を保存する。v5の`PreferencesStore.importLegacy()`は`settings.volume`と`playback.volume`を候補にし、repeat/shuffleも主に`playback`から読む。このため実際のv4.26フィールド名では、`volumeLevel=37`、`repeatMode`、`shuffleEnabled`が新設定へ反映されない。`playbackSpeed`、fade、自動次曲も新設定へ割り当てられない。

### 3.2 保存キューの構造差

- v4.26: `eve_player_v4_saved_queues` / `{id,name,tracks:[{id,title}]}`
- v5.00: `eve_player_v5_saved_queues` / `{id,name,trackIds:[id,...]}`

v5の`SavedQueueStore`は新キーの`trackIds`配列を読み込む。旧キーを読み取って変換する関数や操作経路は確認できない。

### 3.3 履歴・統計の構造差

- v4.26履歴: 曲ID・タイトル・platformを含む履歴要素
- v5履歴: `track`オブジェクトと`playedAt`を持つ要素
- v4.26統計: 曲IDごとに`playCount`,`totalSeconds`,`lastPlayed`,`days`
- v5統計: `playCount`,`tracks`（曲ID→数値）,`totalListeningSeconds`,`lastPlayedAt`

配列/オブジェクトをそのままコピーしても、画面表示・集計・新規追記の意味は一致しない。

### 3.4 検証の深さ

`inspectLegacyData()`/`validateCandidate()`は大枠の配列・オブジェクト型、曲ID重複などを検査するが、17項目の全ネストフィールドをv4.26の`validateBackup()`相当の深さで検証してはいない。したがって「移行候補検証成功」は「各機能Storeがその値を安全に利用できる」ことを意味しない。

## 4. 移行保護・復旧の現状

| 項目 | ソース上の確認結果 | 評価 |
|---|---|---|
| 旧キー読取 | `LEGACY_KEYS`の19キーを読み取り。旧キーは削除しない | 保護上の良い基盤 |
| 移行前スナップショット | 19キーすべてのraw値を`eve_player_v5_migration_backup`へ保存 | スナップショット作成あり |
| 新規保存領域の上書き防止 | v5 userData/schemaが既にある場合は移行拒否 | 安全側 |
| 書込み失敗時 | 新規3キーの書込み前値を記録し、失敗時に戻す | 同一Local Storage書込み内のロールバックあり |
| 旧データ復旧UI | バックアップから旧キーを戻す画面/操作は確認できない | 未実装/未確認 |
| 全アプリバックアップ | 現行コレクションJSONと移行スナップショットはあるが、v5全状態を往復する一括バックアップではない | 未完成 |
| 実ユーザーデータの復元試験 | ユーザーのコピーした実データを使った隔離環境リハーサルは未実施 | 未受入 |

## 5. 担当Phase候補

| 作業 | 担当Phase候補 | Phase 0で行うこと |
|---|---|---|
| 保存領域の責任境界とスキーマ設計 | Phase 1 | 各Storeと保存キーの重複/所有者を確定 |
| 設定フィールドの正規化・旧設定変換 | Phase 1/2 | v4.26実データ形状を受入fixtureに固定 |
| 曲・履歴・統計・キュー・保存キューの変換 | Phase 1/2 | 旧/新の型・意味・欠落項目を定義 |
| メモ・フォルダ・Daily Pick・Radio・Smart Playlist・Ambient | 機能を採用する各担当Phase | 残す/統合/再設計/保留の判断材料を揃える |
| バックアップ形式・プレビュー・復旧UI | Phase 1/6 | 保持・検証・変換・適用・復旧を別段階として要件化 |
| 実ユーザーデータの移行リハーサル | Phase 6 | コピーしたデータを隔離環境で検証する受入項目を準備 |

Phase 0では製品ロジックを修正しない。ここで見つけた不整合を「すべて旧機能を戻す」結論にせず、後続Phaseで価値・コスト・互換性を評価してから実装する。

## 6. 参考資料

- [MDN — Using IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB): object store単位のread/write transaction、schema upgrade、失敗/abortの考え方。
- [MDN — IDBDatabase.transaction()](https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/transaction): transaction scope/mode/durabilityの選択。
- [W3C — Indexed Database API 3.0](https://www.w3.org/TR/IndexedDB/): transactionによる複数レコードのatomicな変更とabort時のrollback。

IndexedDBのtransactionは、複数の関連レコードを一括して更新し、失敗時に中断する設計の参考になる。ただし、Foundation 37ではIndexedDB採用を決定していない。現行Local Storageを含む選択肢を担当Phaseで比較する。

## 7. Phase 0の状態

**Phase 0は継続中。** 今回はv4.26の保存フィールドとv5.00の移行処理の静的照合、およびNode.jsで再現可能な不整合のテストを追加した。製品の保存・移行・再生ロジック、既存ユーザーデータは変更していない。ブラウザ、Provider、PWA、実ユーザーデータの移行/復旧は未受入。
