# v4.26 → v5.00 移行失敗・復旧耐性監査 — Foundation 39

**位置づけ:** Phase 0 / 静的ソース追跡 + Node.js Fault Injection。ブラウザ実機・実ユーザーデータの復旧試験ではない。  
**比較対象:** Foundation 38を基準としたv5.00ソース。  
**変更方針:** 製品の移行・保存ロジックは変更しない。現行挙動を異常系テストで再現し、後続Phaseの要件にする。

## 1. 結論

Foundation 39では、移行の事前読取・バックアップ書込み・本体書込み・スキーママーカー・ロールバック・再実行を追跡した。通常の失敗時に旧キーを削除しない設計は確認できる一方、次の重要な復旧課題がある。

1. **rollback restoration failure（ロールバック処理そのものの失敗）を検知しても、その失敗を握りつぶす。** `applyMigration()`は復元時の例外を空の`catch`で無視し、最終的に「ロールバックしました」と読めるエラーを投げる。実際には新しい`user_data`が残るケースをFault Injectionで再現した。
2. **`user_data`はスキーママーカーより先に書かれるが、アプリの読取側はマーカーを確認しない。** `user_data`書込み後・`schema_version`書込み前に終了した状態を再現すると、`readMigratedUserData()`は未確定データを読み込む。一方、再移行は既存`user_data`を理由に拒否され、通常UIに復旧手段はない。
3. **stale candidate（古い移行プレビュー）を検出できない。** 移行プレビュー後に旧データが変更されても、古いcandidateを適用できる。 新しい`user_data`にはプレビュー時点の値、バックアップにはCommit時点の値が入る。元の旧キーは残るため直接消失ではないが、復元データとバックアップの基準時点が異なる。
4. **pre-existing backup（既存の移行バックアップ）を、成功時に確認なしで上書きする。** v5の本体キーがまだない状態で再実行すると、以前のバックアップが新しいスナップショットに置き換わる。
5. **バックアップを生成する処理はあるが、現行コードにそのバックアップを復元する処理は見当たらない。** バックアップの存在とユーザーが復元できることは別である。
6. **Local Storageの容量不足は通常の例外経路で中断される。** 旧キーを保持したまま全旧キーのスナップショットを追加するため、バックアップ複製分の容量も必要。バックアップ書込み時の失敗は旧データを保持するが、容量見積りやユーザー向けの復旧導線はない。
7. **保存領域の読取不能時、UIの「旧データなし」表示と読取エラーの区別が不十分。** `inspectLegacyData()`は読取問題を返すが、起動側は`hasLegacyData`だけで分岐するため、旧データ未検出として表示する可能性がある。

## 2. 現在の処理順

`assets/js/data/migration.js`の`applyMigration()`は次の順で処理する。

1. `user_data` / `schema_version`の既存有無を確認。
2. candidateを検証。
3. 19個の旧キーを読んでバックアップ用snapshotを作成。
4. 書込み前の新キー状態をsnapshot。
5. `eve_player_v5_migration_backup`を書込。
6. `eve_player_v5_user_data`を書込。
7. `eve_player_v5_schema_version`を書込。
8. 例外時は3つの新キーを元に戻そうとする。

スキーママーカーを最後に書く順番自体はcommit markerの考え方に近い。ただし、読取側`readMigratedUserData()`はマーカーを確認せず`user_data`だけを読むため、現在は「最後にマーカーが書かれた場合のみ確定」という契約が一貫していない。

## 3. Fault Injection結果

| ケース | 現行挙動 | 評価 |
|---|---|---|
| 旧キーの読取例外 | `inspectLegacyData()`に`storage-read-failed`を記録し、sourceを変更しない | 部分的に安全。UI表示は要改善 |
| apply前提条件の読取例外 | 書込み前に例外終了 | sourceは保持。UI側でエラー表示可能 |
| バックアップ書込み時のQuota相当例外 | catchへ入り、新規キーを元に戻す | 通常のFake Storageでは安全。実ブラウザの容量限界は未検証 |
| `user_data`書込み失敗 | 既存バックアップ値を含め新規キーを復元 | rollbackが成功すれば安全 |
| rollbackの`removeItem`失敗 | 例外を握りつぶし、部分的な`user_data`が残る。エラー文はrollback済みを示唆 | **重大な不整合** |
| `user_data`後・schema前の中断状態 | 読取側が`user_data`を採用。再移行は既存データ扱いで拒否 | **復旧経路不足** |
| 既存migration backupがある状態で成功 | 旧backupを上書き | **バックアップ世代の保護不足** |
| プレビュー後に旧キーが変更 | 古いcandidateを適用し、最新sourceを別途backup | **stale preview検知なし** |
| 移行成功後に再実行 | 既存v5キーを検出して拒否 | 重複適用の防止として有効 |

再現テストは`tests/migration-failure-recovery-audit.test.mjs`。既存119件に異常系9件を追加する。

## 4. 重要なコード境界

- `applyMigration()`はロールバック各操作の失敗情報を保持しない。
- `readMigratedUserData()`はschema markerを検証しない。
- 移行UIは起動時にcandidateを一度作成し、クリック時にそのcandidateを使う。commit直前の再検査・差分検出がない。
- `eve_player_v5_migration_backup`は既存値の有無をチェックせず上書きする。
- `StorageService.restoreSnapshot()`は定義されているが、migration backupのユーザー向け復元処理から呼び出されていない。
- `StorageService.write()`は`setItem()`例外を呼出側へ返すだけで、バックアップや復旧UIを提供しない。
- 旧キー自体は移行時に削除されない。現状の主リスクは、旧データの直接削除よりも、確定状態の誤認・古いcandidateの採用・復旧手段不足・過去backupの上書きである。

## 5. 後続Phaseに渡す要件候補

1. **状態を明示する:** `not-started / inspecting / preview-ready / committing / committed / rollback-incomplete / recovery-required`等を定義する。
2. **source fingerprintを照合する:** preview時点とcommit直前の旧キー集合が異なれば中止し、再プレビューを要求する。
3. **バックアップ世代を保護する:** 既存backupを無言で上書きしない。世代管理・ユーザー確認・外部exportを比較する。
4. **rollbackの成否を報告する:** 全操作の成功/失敗を記録し、rollback incomplete時に「復旧が必要」と表示する。成功したと偽らない。
5. **commit markerを読取側でも強制する:** schema markerとpayloadの組を一貫したcommit契約にする。中断状態を通常データとして採用しない。
6. **実際に復元できる手段を作る:** migration backupの検証・preview・restore・再起動後確認を設計する。
7. **容量不足を想定する:** `QuotaExceededError`を分類し、旧データを削除して容量を空けるよう促さず、export等の安全な代替を案内する。`navigator.storage.estimate()`は推定値であり保証ではない。
8. **重複実行と複数タブを考慮する:** commit lock、移行ID、重複候補検出、競合検知を比較する。
9. **失敗点を網羅する:** backup write / payload write / marker write / rollback remove / rollback restore / quota / access denied / interrupted state / stale source / duplicate run / backup already existsを試験する。

保存基盤をIndexedDBへ移す場合は、複数データ更新を同一transactionにまとめ、`complete`/`abort`をcommit結果として扱える設計を比較する。ただし、IndexedDBでもブラウザ終了・I/O・Quota等でtransactionはabortし得るため、「失敗しない」保証ではなく、失敗を検知してロールバックできる境界として評価する。

## 6. 参考資料

- [MDN — Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria): Web StorageはlocalStorage 5 MiB / sessionStorage 5 MiBの上限があり、容量超過時に`QuotaExceededError`が発生する。`navigator.storage.estimate()`は推定値。
- [MDN — Storage.setItem()](https://developer.mozilla.org/en-US/docs/Web/API/Storage/setItem): `setItem()`が容量超過時に例外を投げること。
- [MDN — Using IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB): request errorがtransaction abort/rollbackにつながる既定動作と、transaction完了の追跡。
- [MDN — IDBTransaction.abort()](https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/abort): transactionに関連付けられた変更をrollbackする動作。

## 7. Foundation 39の検証範囲

- Foundation 38 ZIPを作業基準として継承。
- 既存自動テストを再実行し、119/119成功を確認してから新規監査テストを追加。
- Fake Storageによる読取例外・書込例外・rollback失敗・中断状態・古いcandidate・既存backup上書きを再現。
- 製品の移行・保存・再生ロジックは変更しない。
- 実ブラウザのQuotaExceededError、複数タブ競合、ブラウザ強制終了、実ユーザーデータの復元は未検証。

**Phase 0は継続中。** この監査は現行コードの失敗境界を記録するものであり、移行・復旧機能が完成したことを示さない。
