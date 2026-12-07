# v4.26 → v5.00 データ損失・変換・復元可能性監査 — Foundation 38

**位置づけ:** Phase 0 / 静的ソース比較・Node.js監査テスト。実ブラウザ・実ユーザーデータ受入ではない。  
**比較対象:** v4.26配布ソースとFoundation 37のv5.00ソース。  
**変更方針:** 製品の保存・移行・再生ロジックは変更しない。移行設計の候補と、変換時の損失を明文化する。

## 1. 結論

Foundation 37の「旧データ形状と新データ形状が違う」という発見を、Foundation 38では**変換できる情報／変換できるが情報が落ちる情報／現行機能の受け皿がない情報**に分けた。

最も重要な新しい確認は次のとおり。

1. **内蔵279曲カタログはv4.26とv5.00で完全一致。** 件数だけでなく、全レコードがID・全フィールドで一致した。したがって既存279曲を移行する必要はない。一方、v4.26の`eve_player_v2_tracks`は初期化後の`songs`全体を書き戻すため、ユーザー追加曲が含まれる可能性がある。v5.00はこの`userData.tracks`をランタイムCatalogへマージしないため、ユーザー追加曲は保持されても利用可能な曲として復元されない。
2. **履歴の再構成は可能だが、再生日時は復元できない。** v4.26履歴は`{id,title,platform}`で、再生日時を保存していない。v5履歴は`{track:{id,title},playedAt}`。日時を現在時刻で捏造せず、「日時不明」を表現できる新スキーマが必要。
3. **統計は集約値の一部を算出できるが、日別・曲別の詳細を現行v5形式に完全には格納できない。** v4.26は曲別`playCount/totalSeconds/lastPlayed/days`、v5は全体集計と曲別回数を持つ。合計再生回数・合計秒数・曲別回数・最新再生日は算出候補だが、日別履歴・曲別秒数・曲別最終再生日を捨てることになる。
4. **v4.26のリピート値はv5の選択肢と意味が一致しない。** `infinite`はv5の`one`（同じ曲を繰り返す）へ変換候補。`off`は`off`。`once`は1回だけ再生後に通常の次曲処理へ進むモードであり、v5の`one`/`all`に完全対応しない。`all`はv4.26に同等値がない。
5. **コレクションの一部はID単位で変換できるが、メタデータは現行Storeの取込で落ちる。** プレイリストの説明・フォルダ所属・固定状態・作成/更新日時は`CollectionStore.importLegacyData()`の保存形状に含まれない。
6. **移行ペイロードに保持されたことは、ランタイム復元の成功ではない。** 現在の移行ボタンは旧値を`userData`へ保存する。別の明示操作でお気に入り・プレイリスト・設定を部分取込する経路はあるが、履歴・統計・NEXT UP・保存キュー等を一括してStoreへ配布する変換パイプラインはない。

## 2. 279曲カタログ照合

| 比較 | 結果 |
|---|---:|
| v4.26 `data/songs.json` | 279曲 |
| v5.00 `data/songs.json` | 279曲 |
| ID集合 | 完全一致 |
| 各IDのレコード全体 | 279/279完全一致 |
| v4.26のみのID / v5.00のみのID | 0 / 0 |

この結果は内蔵カタログの一致を示す。`eve_player_v2_tracks`に保存されたユーザー追加曲がv5.00で使えることは意味しない。v4.26は起動時に内蔵曲とユーザー追加曲を含む`songs`を`save()`で保存する。v5.00の`Catalog`は配布カタログを読み込み、移行された`userData.tracks`を追加する経路を持たない。

**後続Phase要件:** 旧トラック配列をそのまま上書きせず、内蔵279曲と照合したうえでユーザー追加曲候補だけを抽出する。ID衝突、platform、タイトル、カテゴリ、重複、無効IDを個別に検証し、元データと未照合レコードを保持する。

## 3. 17バックアップ項目：変換可能性マトリクス

| 項目 | v4.26の情報 | v5.00の現状 | 変換可能性 | 変換時の損失・注意 | 後続Phase候補 |
|---|---|---|---|---|---|
| `tracks` | 内蔵曲＋ユーザー追加曲を含み得る曲オブジェクト配列 | `userData.tracks`に保持。Catalogへマージしない | 内蔵曲は照合不要。追加曲候補は抽出可能 | 追加曲は現状再生・編集に使えない。レコードごとの検証が必要 | Phase 1/2 |
| `history` | `{id,title,platform}`配列、最大20件 | `userData.history`に保持。v5 Historyは`{track,playedAt}` | ID/titleを`track`へ変換可能 | 旧履歴に再生日時なし。platformはIDから推定可能な場合があるが原値を保持すべき | Phase 2 |
| `theme` | HEXカラー文字列 | `legacyTheme`として保持。v5は4テーマID | 元HEXの保持は可 | 既存テーマIDへの近似変換は色の損失。自動選択は要判断 | Phase 3/5 |
| `favorites` | 曲ID文字列配列 | 正規化表示・`CollectionStore.importLegacyData()`あり | ID単位で変換可能 | Catalog未登録IDは通常のお気に入り表示に解決できない。raw ID保持が必要 | Phase 1/2 |
| `playlists` | `id/name/trackIds`、任意の`description/folderId/pinned/createdAt/updatedAt`等 | CollectionStoreは`id/name/trackIds`中心 | ID・名前・曲順は変換可能 | 説明、フォルダ、固定、日時等が現行取込で失われる | Phase 1/3 |
| `folders` | `id/name/parentId` | ランタイムStore/UIなし | 親子関係の構造変換は可能 | 表示・編集する機能がない。循環・孤立親の検証が必要 | Phase 3 |
| `playlistSortMode` | `manual/name/created/updated` | v5のコレクション設定に反映なし | 値自体は保持可能 | 適用先のUI/設定がない | Phase 3 |
| `queue` | `{id,title}`配列 | PlaybackManagerは曲オブジェクト配列を読む | Catalogに存在するIDは曲オブジェクトへ解決可能 | 未照合ID・ユーザー追加曲は解決できない。順序を保持する必要 | Phase 2 |
| `savedQueues` | `{id,name,tracks:[{id,title}]}` | SavedQueueStoreは`{id,name,trackIds}` | 各`tracks[].id`を`trackIds[]`へ変換可能 | 旧キーを読む取込処理がない。曲タイトルはCatalogから再取得するかraw保持 | Phase 1/2 |
| `settings` | auto-next、`repeatMode`、shuffle、`volumeLevel`、speed、fade | PreferencesStoreにvolume/repeat/shuffleの一部のみ | volume/shuffle/off/infiniteは変換候補 | `once`は意味が異なり直接変換不可。auto-next/speed/fadeは受け皿なし。現行importerは`volumeLevel`等を読まない | Phase 1/2 |
| `playback` | `{id,title,platform,savedAt}`（前回再生曲） | `userData.playback`に保持 | 曲IDから現Catalogへ解決可能 | v5に前回再生位置/曲を復元するUI・処理なし。設定値として扱ってはならない | Phase 2 |
| `notes` | 曲ID→文字列（最大2000文字） | `userData.notes`に保持。v5メモStore/UIなし | IDと本文の保持は可 | platformをキーに含まない旧ID規則の確認、メモUIなし | Phase 3 |
| `statistics` | `tracks[id]`に`playCount/totalSeconds/lastPlayed/days` | v5は全体集計と曲別数値回数 | 合計回数・合計秒数・曲別回数・最新日時は算出候補 | 日別回数、曲別秒数、曲別最終日時を現行v5形式へ完全格納できない | Phase 2 |
| `dailyPick` | `null`または`{id,date}` | v5機能/Storeなし | 元データ保持は可 | 再開・日付更新・曲未照合時の動作が未定義 | Phase 4 |
| `radio` | `{active,mood,seedId,order,played}` | v5 Radio Modeなし | 値の保持・配列ID照合は可 | 再生アルゴリズム・候補条件・再開処理がない | Phase 4 |
| `smartRules` | `all/any`と最大2条件のルール | v5 Smart Playlist評価/UIなし | ルール構造は保持可能 | 条件フィールド・演算子・値の意味を再実装しない限り実行不可 | Phase 4 |
| `ambient` | `null`またはON/OFF・音量・プリセット | v5 Ambient Mixerなし | 元設定の保持は可 | Web Audioの生成・復元・プリセットUIがない | Phase 4 |

## 4. 旧Local Storageのみの追加キー

17個のバックアップ`data`項目とは別に、次の2キーも19キーの旧キー一覧に含まれる。

| キー | 旧値 | v5側の状況 | 方針候補 |
|---|---|---|---|
| `smartSort` | Smart Playlistの並び順文字列 | raw文字列を保持するのみ | Smart Playlist採否と同時に評価 |
| `niconicoMigration` | 一度きりのNicoNico追加フラグ | v5内蔵カタログにNicoNico 62曲を含む | v5で再利用する必要性は低い可能性。移行監査情報として保持 |

## 5. 設定値の意味を混同しない

v4.26の`settings`は次の形で保存される。

```js
{
  autoNextEnabled: true,
  repeatMode: "off", // "once" | "infinite"もある
  shuffleEnabled: true,
  volumeLevel: 37,
  playbackSpeed: 1.25,
  fadeTransitionEnabled: true,
  fadeDurationSeconds: 5
}
```

v4.26の`playback`は設定オブジェクトではなく、最後に選択した曲のメタデータである。

```js
{
  id: "abcdefghijk",
  title: "Example track",
  platform: "youtube",
  savedAt: "2026-12-07T00:00:00.000Z"
}
```

リピートの意味:

| v4.26 | 意味 | v5候補 | 判定 |
|---|---|---|---|
| `off` | リピートなし | `off` | 同等 |
| `infinite` | 現在の1曲を無限に繰り返す | `one` | 同等候補 |
| `once` | 現在の1曲を1回だけ追加で再生後、通常の次曲処理へ進む | なし | 意味を保つ直接変換なし |
| `one`（旧互換値） | v4.26起動時に`infinite`へ読み替え | `one` | 読み替えを経て同等候補 |
| v5 `all` | カタログ一巡後に全体を繰り返す | 旧値なし | 逆方向の対応なし |

`autoNextEnabled`はv5に同じ設定項目がない。`playbackSpeed`とfadeも現行v5の設定/Provider機能に対応がない。数値やbooleanを似た名前の項目へ押し込まず、未対応値として保持する。

## 6. 推奨する変換契約（まだ未実装）

後続Phaseで移行処理を作る場合、各データ項目を次の4段階に分ける。

1. **Read-only inspection:** 旧キーを読むだけ。元のraw値・件数・警告を保持。
2. **Normalize:** 形式・型・ID・参照関係を検証し、変換候補を生成。未知フィールドは削除しない。
3. **Preview:** 追加・更新・未照合・変換不能・損失予定の件数と具体例を表示。日時などの値を捏造しない。
4. **Commit / rollback:** 明示確認後に新Storeへ適用。失敗時は新規書込みをロールバックし、旧データを保持。結果レポートと復元可能なバックアップを残す。

すべての変換は**冪等性**（同じ移行を再実行して二重登録しないこと）、順序保持、ID衝突処理、上限・不正データ処理、途中失敗時の中断をテストする。

## 7. 外部参考調査 — バージョン付きスキーマ移行

- [Dexie — Version](https://dexie.org/docs/Version/Version): スキーマ版ごとの定義と`upgrade()`関数を明示し、既存データを段階的に更新する設計例。過去のupgraderを不用意に書き換えない運用が参考になる。
- [Dexie — Design](https://dexie.org/docs/Tutorial/Design): 複数バージョンのupgraderを順に適用し、失敗時にトランザクションをロールバックする考え方。移行を段階化する参考になる。
- [Dexie — Transaction](https://dexie.org/docs/Transaction/Transaction): read-only/read-write transactionとcomplete/abort/errorの状態を扱うAPI資料。

Dexie/IndexedDBの採用は決定していない。Local Storage継続、IndexedDB、または段階的な併用を、後続の保存基盤Phaseで容量・複雑性・バックアップ・互換性・PWA要件と比較する。

## 8. Foundation 38の検証範囲と未確認事項

- ソース静的比較：v4.26とFoundation 37を使用。
- カタログ比較：279/279の全レコード完全一致をNode.jsテストで確認。
- データ形状：v4.26の保存処理とv5 Store/PlaybackManagerの読み書き形式を照合。
- 未実施：ブラウザ実機、実ユーザーLocal Storageのコピー移行、実バックアップの往復、Provider実再生、PWA更新/ロールバック。
- 製品ロジック・既存ユーザーデータ：変更なし。

**Phase 0は継続中。** 本書は変換設計候補を記録する監査資料であり、移行機能が完成したことを示さない。
