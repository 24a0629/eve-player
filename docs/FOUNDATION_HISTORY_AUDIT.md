# Foundation 1〜31 実装履歴の再監査

**調査:** Foundation 32 / 2026-12-07  
**対象:** Libraryから取得できたFoundationアーカイブと、Foundation 31のREADME/CHANGELOG/コード  
**目的:** 既存成果を捨てずに把握し、今後の担当Phaseを決めるための履歴整理。

## 1. アーカイブ確認結果

- `EVE_PLAYER_v5.00_foundation.zip` のCHANGELOGは自分自身を **Foundation 1** と記載。
- `EVE_PLAYER_v5.00_foundation2.zip`〜`foundation31.zip` は確認できた。
- 現在のLibrary内には、独立した `foundation0.zip` は見つからなかった。会話上の「Foundation 0」が別の作業段階を指す場合、その元資料はこのアーカイブ群だけでは確認できない。
- よって、現時点でソースアーカイブから直接検査できたのはFoundation 1および2〜31。Foundation 0の独立成果物が存在したと推測して埋めない。

## 2. Foundationごとの記録

| Foundation | アーカイブから確認できた主な作業 |
|---:|---|
| 1 | モジュール分割、state/event/lifecycle、storage、旧キー調査、Provider/Playbackの骨格 |
| 2 | 明示的な旧データ取り込み、versioned envelope、確認・非破壊方針 |
| 3 | Provider contract、YouTube/NicoNicoアダプターの初期化、PlaybackManager、shuffle/repeat/error skip |
| 4 | 279曲カタログ、検索可能なライブラリ、NEXT UP UI |
| 5 | YouTube IFrame APIと再生操作の接続 |
| 6 | タイムライン、シーク、音量、shuffle/repeat UI |
| 7 | 再生履歴、基本統計、キュー永続化、エラー時の次曲処理 |
| 8 | 移行前バックアップ、検証、上書き拒否、ロールバック |
| 9 | 移行済みお気に入り・プレイリストの読み取り表示 |
| 10 | お気に入り・プレイリストCRUD、JSONコレクションバックアップ |
| 11 | 旧コレクションの明示的な取り込み・重複しない統合 |
| 12 | 音量・リピート・シャッフルなどの設定保存 |
| 13 | カラーテーマ |
| 14 | レイアウトプリセット |
| 15 | セクション表示・順序カスタマイズ |
| 16 | 基本設定／詳細設定の整理 |
| 17 | メインナビゲーション |
| 18 | 再生画面の表示改善 |
| 19 | 検索・カテゴリ・ソート・リスト/カード表示 |
| 20 | 複数曲選択、再生中表示、曲詳細 |
| 21 | プレイリストからNEXT UPへの一括追加・直接再生、キュー並べ替え |
| 22 | NEXT UP保存・復元・追加・名前変更・削除 |
| 23 | プレイリストと保存キューの相互変換 |
| 24 | プレイリスト内の曲順編集・保存 |
| 25 | プレイリスト複製、複数選択、一括削除・移動 |
| 26 | プレイリスト一覧の並べ替え・順序保存・曲数表示 |
| 27 | 空プレイリスト案内、未照合曲数表示 |
| 28 | ライブラリ複数選択曲のプレイリスト一括追加 |
| 29 | プレイリスト比較（共通曲・固有曲・未照合ID） |
| 30 | お気に入り・プレイリスト・保存キュー間の連携、保存失敗時rollback |
| 31 | Phase 0の第1段階監査、カタログ/19キー照合、旧データ型判定の修正 |

## 3. スナップショット差分から見えた開発の流れ

- Foundation 1〜3：モジュール構造、移行の保護、Provider/Playbackの骨格を形成。
- Foundation 4〜7：ライブラリ、YouTube再生、基本的な再生制御・履歴を追加。
- Foundation 8〜12：旧データ保護・取り込み、コレクション編集、設定保存を追加。
- Foundation 13〜20：テーマ、レイアウト、ナビゲーション、ライブラリ操作を拡張。
- Foundation 21〜30：キューとコレクションの操作を段階的に強化。
- Foundation 31：監査を開始したが、v4.26の全機能・全操作・全データ構造を網羅していないため、Phase 0完了宣言は早すぎた。

各アーカイブのファイル差分では、Foundation 1から31までにテスト群・モジュール・ドキュメントが段階的に増えている。一方で、README/CHANGELOGの記述は古いFoundation番号の説明を重複して含むスナップショットもあり、文書の更新漏れや番号のずれも監査対象とする。

## 4. Foundation 31の再評価で見つかったこと

1. Foundation 31の`README.md`と`docs/PHASE0_AUDIT.md`はPhase 0を完了と記載していたが、関数・DOM操作・バックアップ全項目・外部参考資料の体系的な棚卸しが不足していた。**この完了判定は撤回する。**
2. Foundation 31の`index.html`のヘッダー表示は `FOUNDATION 30` のまま。package versionとService Worker cacheは31であり、ビルドラベルが古い。
3. Foundation 31のREADMEはNicoNico Providerを「基礎実装」と説明しているが、`assets/js/providers/niconico.js`は初期化時に未対応エラーを返す。再生実装と呼べる状態ではない。
4. 279曲の内蔵カタログはv4.26とファイルバイト単位で一致する。ただし、ユーザー追加曲・ユーザー保存データ全般の意味的移行が完了したことを示さない。
5. Foundation 30の成果は維持し、Phase 0で不用意にコードを削除・改変しない。修正が必要なら担当Phaseの作業項目に登録する。

## 5. Foundation 0〜31を扱う際の原則

- 現在の成果を「正しい」と決めつけず、コード・テスト・README・CHANGELOGで確認する。
- 自動テストがあることと、ブラウザで実際に使えることを分けて評価する。
- 既存機能の削除・改変・統合・再設計は、原則として担当Phaseで行う。
- Phase 0では問題点・改善案・依存関係・担当Phaseを記録する。監査対象を変えてしまう変更は避ける。
- 各Foundationの変更内容は、アーカイブ間の実ファイル差分とCHANGELOGを照合する。

## 6. Foundation 32での更新

Foundation 32では監査の基礎資料として、v4.26の全機能・画面・関数・保存データの一覧と、外部参考資料の調査ログを新規作成する。Foundation 31のPhase 0完了記載を修正し、Phase 0を継続扱いに戻す。

## 7. Foundation 32〜42の継続監査ログ

Foundation 32以降は、各Foundation ZIPのREADME/CHANGELOG、コード、テストを基に、Phase 0の調査範囲を拡張している。ここでは個々の全変更ではなく、後続監査の主題を記録する。

| Foundation | 主な監査テーマ | 主資料 |
|---:|---|---|
| 32 | Phase 0再監査、v4.26全機能/画面/保存キー、参考資料の初回横断調査 | `V426_FEATURE_INVENTORY.md`, `V426_DATA_SCHEMA.md` |
| 33 | v5.00内部構造、モジュール/DOM/Provider/Store境界 | `V5_INTERNAL_AUDIT.md` |
| 34 | v4.26とv5.00の機能・データ対応 | `V426_V5_FEATURE_CROSSWALK.md` |
| 35 | UI操作からevent/state/persistenceまでの追跡 | `UI_INTERACTION_TRACE.md` |
| 36 | v4.26とv5.00の操作パリティ | `V426_OPERATION_PARITY_AUDIT.md` |
| 37 | v4.26の実データ形状とmigration field mapping | `V426_V5_DATA_MIGRATION_AUDIT.md` |
| 38 | 旧データの損失・変換可能性・カタログ照合 | `V426_V5_DATA_RECONCILIATION.md` |
| 39 | 移行失敗、rollback、再実行、復旧可能性 | `MIGRATION_FAILURE_RECOVERY_AUDIT.md` |
| 40 | localStorage/IndexedDB比較、複数タブ整合性 | `STORAGE_ARCHITECTURE_AUDIT.md` |
| 41 | バックアップ形式と復元プロセス | `BACKUP_RESTORE_AUDIT.md` |
| 42 | v5保存データ、旧データ、配布データ、派生データの全体棚卸し | `V5_DATA_INVENTORY_FOUNDATION42.md` |

Foundation 32〜42の監査は、実装の完了を意味しない。各資料に記載した未検証事項とPhase 0の完了条件を引き続き管理する。
