# v4.26 → v5.00 機能・データ対応表 — Foundation 34

**位置づけ:** Phase 0 / 静的ソース監査。**実機受入ではない。**  
**比較対象:** v4.26の機能・保存スキーマインベントリとFoundation 33のコードベース（Foundation 34時点で再照合）。  
**変更方針:** 本書作成では既存のアプリ動作・データを変更しない。

## 1. 判定語彙

- **実装あり（静的）**：該当するコード・画面・ストアがソースにある。動作保証ではない。
- **部分実装**：基礎要素はあるが、旧機能の全操作・データ変換・画面利用のいずれかが不足。
- **未実装／プレースホルダー**：対応コードがない、または明示的に未対応。
- **保持のみ**：旧データを移行ペイロード／バックアップに残すが、v5機能として利用できない。
- **未確認**：静的証拠だけでは結論できない。
- **方針保留**：v5へ同じ機能を残すか、改善・統合・削除するか未決定。

## 2. 機能クロスウォーク

| v4.26機能 | v5.00で確認できた実装 | 状態 | 未解決点・注意 | 担当Phase案 | Phase 0時点の扱い |
|---|---|---|---|---|---|
| 内蔵カタログ | `data/songs.json`、`Catalog` | 実装あり（静的） | 279曲一致は既存テストで確認。ユーザー追加曲は別途移行・重複規則が必要 | 1/2 | 継承候補 |
| ユーザー追加曲 | 旧`tracks`は移行候補へ保持 | 保持のみ | 現在のカタログへの統合・編集UI・重複処理を確認できない | 1/2/3 | 方針保留 |
| YouTube再生 | `YouTubeProvider`、IFrame API接続 | 部分実装 | ブラウザ実機・動画別エラー・自動再生制限・保存音量適用を未検証 | 2/6 | 改善候補 |
| NicoNico再生 | `NicoNicoProvider` | 未実装／プレースホルダー | `initialize()`が意図的に例外。再生可能と表現しない | 2/6 | 再設計または保留 |
| 前/次/再生/一時停止/停止 | `PlaybackManager`、プレイヤーUI | 部分実装 | Provider別の全状態遷移・例外時の操作を実機確認 | 2/6 | 改善候補 |
| 自動次曲・リピート・シャッフル | `PlaybackManager`、設定保存 | 実装あり（静的） | v4のrepeat cycle/fade等との同等性、操作UIの網羅性 | 2 | 改善候補 |
| 音量・再生速度・フェード | 音量UIとPlaybackManagerの音量、設定ストア | 部分実装 | 速度・フェードの旧機能相当UIを確認できず。起動時音量のProvider反映に懸念 | 2 | 改善候補 |
| 再生タイムライン・シーク | seek slider、Provider時刻/seek API | 部分実装 | 実Providerでの更新周期・シーク可否・エラー処理 | 2/6 | 改善候補 |
| NEXT UPキュー | PlaybackManager内キュー、描画・移動/削除 | 実装あり（静的） | 旧スワイプ/ドラッグ操作は同等確認できず。独立`QueueStore`はruntime未使用 | 2/3 | 統合方針保留 |
| 保存キュー | `SavedQueueStore`、保存/一覧描画 | 部分実装 | v4保存キューの自動意味変換・名称/曲順の復元を確認できず | 1/2/3 | 改善候補 |
| お気に入り | `CollectionStore`、お気に入り一覧/操作 | 実装あり（静的） | 旧お気に入りIDの取り込みは手動導線。UI実動作は未確認 | 1/3 | 継承・改善候補 |
| プレイリスト | `CollectionStore`、CRUD/複数操作/JSON入出力 | 部分実装 | v4の説明・ピン留め・作成/更新日時等の全属性・UI操作は未照合 | 1/3 | 改善候補 |
| フォルダ | 旧`folders`を移行ペイロードに保持 | 保持のみ | v5のフォルダストア/UIなし | 1/3 | 方針保留 |
| 曲詳細・編集 | ライブラリ内の簡易詳細表示 | 部分実装 | 旧詳細画面、曲情報編集、個別操作の同等性なし | 3 | 再設計候補 |
| 曲メモ | 旧`notes`を移行ペイロードに保持 | 保持のみ | メモの表示・編集・検索UIなし | 1/3 | 方針保留 |
| 履歴 | PlaybackManagerの新履歴保存・表示 | 部分実装 | 旧履歴の変換・表示同等性・最大件数・順序を照合要 | 1/2/3 | 改善候補 |
| 統計 | PlaybackManagerの新再生回数/時間 | 部分実装 | 旧日別統計・最終再生日・上位曲等の意味変換・画面表現が未完 | 1/2/3 | 改善候補 |
| Daily Pick | 旧`dailyPick`を保持 | 保持のみ | 日付・曲IDの利用画面/更新ロジックなし | 1/4 | 方針保留 |
| Radio Mode | 旧`radio`を保持 | 保持のみ | mood/seed/order/playedの再開・操作UIなし | 1/4 | 方針保留 |
| Smart Playlists | 旧`smartRules`/`smartSort`を保持 | 保持のみ | ルール評価・編集・プレビュー・並び替えなし | 1/4 | 方針保留 |
| Ambient Mixer | 旧`ambient`を保持 | 保持のみ | Web Audio生成・4環境音・プリセットUIなし | 1/4/5 | 方針保留 |
| Sleep Timer / Fade | v5側で同等の画面・タイマー機構を確認できず | 未実装／未確認 | 現行PlaybackManagerのtimer lifecycleも別途精査 | 2/4 | 方針保留 |
| ミニ/拡大プレイヤー・Media Session | 現行HTML/JSに同等UIを確認できず | 未実装／未確認 | OS連携・バックグラウンド再生の必要性を判断 | 3/6 | 方針保留 |
| Theater Mode | 現行HTML/JSに同等UIを確認できず | 未実装／未確認 | v5のプレイヤー表示方針と合わせて判断 | 3/5 | 方針保留 |
| テーマ・レイアウト | `PreferencesStore`、4テーマ、3レイアウト、5セクション | 実装あり（静的） | 旧HEXテーマは直接同値でない。移行マッピングなし | 1/3/5 | 改善候補 |
| 全体バックアップ | コレクションJSON入出力、移行前スナップショット | 部分実装 | v4の17項目を一括で往復するバックアップではない | 1/6 | 再設計候補 |
| PWA / Service Worker | manifest、SW、app-shell cache | 部分実装 | 公開環境・更新・オフライン・旧キャッシュ共存は実機未確認 | 1/6 | 改善候補 |

## 3. 旧バックアップ17項目のデータ対応

| v4.26 backup `data`項目 | v5移行候補への格納 | v5機能ストアへの意味変換・利用 | 状態 |
|---|---|---|---|
| `tracks` | `userData.tracks` | カタログ統合は未確認 | 保持のみ |
| `history` | `userData.history` | PlaybackManagerの履歴へ変換する処理を確認できず | 保持のみ |
| `theme` | `userData.theme` | `rawTheme`として参照可能。旧HEX→テーマ変換なし | 部分利用 |
| `favorites` | `userData.favorites` | `normalizeMigratedUserData`で曲参照へ変換。Storeへの自動反映は別導線 | 部分実装 |
| `playlists` | `userData.playlists` | `normalizeMigratedUserData`で曲参照へ変換。全属性/Store反映は限定的 | 部分実装 |
| `folders` | `userData.folders` | フォルダ機能なし | 保持のみ |
| `playlistSortMode` | `userData.playlistSort`（旧キー名の論理名） | 現行コレクションUIへ適用なし | 保持のみ |
| `queue` | `userData.queue` | 現行PlaybackManagerキューへ自動投入なし | 保持のみ |
| `savedQueues` | `userData.savedQueues` | `SavedQueueStore`へ自動変換なし | 保持のみ |
| `settings` | `userData.settings` | `PreferencesStore.importLegacy`で一部設定を取り込み可能 | 部分実装 |
| `playback` | `userData.playback` | `rawPlayback`として参照可能。前回曲復元UIなし | 保持のみ |
| `notes` | `userData.notes` | メモ機能なし | 保持のみ |
| `statistics` | `userData.statistics` | `rawStatistics`として参照可能。統計Storeへ変換なし | 保持のみ |
| `dailyPick` | `userData.dailyPick` | 機能なし | 保持のみ |
| `radio` | `userData.radio` | 機能なし | 保持のみ |
| `smartRules` | `userData.smartRules` | 機能なし | 保持のみ |
| `ambient` | `userData.ambient` | 機能なし | 保持のみ |

> 注意：移行処理は19個の旧Local Storageキーをスナップショットし、`userData`へ保持する。これは17項目すべての機能移行・画面利用・復元を意味しない。旧キー名とバックアップ内フィールド名は同じでない項目がある。

## 4. v5画面・操作の静的対応

現在の主な画面領域は `player`、`library`、`collection`、`history`、`preferences` と移行パネル。v4.26の11画面をそのまま再現した構成ではない。

| v5 UI領域 | HTML/JSで確認できた操作 | 注意 |
|---|---|---|
| Player | 再生/一時停止、停止、次曲、shuffle、repeat、seek、音量 | YouTube Provider前提の部分あり。Provider実動作は未検証 |
| Library | 検索、カテゴリ、ソート、リスト/カード、複数選択、キュー追加、詳細、favorite/playlist action | 動的行ボタンもあり、静的ID監査だけでは全操作検証にならない |
| Queue | 今すぐ再生、上下移動、削除、全消去、保存 | ドラッグ/スワイプは現行描画から確認できない |
| Collections | favorite一覧、プレイリスト作成、旧コレクション取込、JSON入出力 | 旧取込はユーザー操作。すべての旧属性は未復元 |
| History | 履歴・統計の表示 | 旧データの変換・表示項目の同等性は未完 |
| Preferences | テーマ、レイアウト、セクション表示/順序、外観リセット、旧設定取込 | 旧テーマHEXの対応は未実装 |
| Migration | 旧データ検出、検証、手動移行、事前バックアップ、旧キー保持 | 取り込み後の各機能への配布・切り戻しUIは未完 |

## 5. Phase 0で確定できた重要なギャップ

1. **移行ペイロードの存在と機能移行を分離する必要がある。** 現状の移行は安全な保持に重点があり、全機能の意味的移行は行っていない。
2. **旧バックアップ17項目のうち、完全にv5機能へ変換・表示できると確認できる項目はない。** お気に入り/プレイリスト/設定に部分的な変換経路がある。
3. **NicoNicoは再生機能ではない。** Provider登録はあるが初期化で例外を返す。
4. **現行Queueの実体はPlaybackManager内。** 独立QueueStoreはruntime未使用で、責任の重複がある。
5. **v4.26の機能数をv5のUI数と単純比較できない。** v5は画面を統合・再編した構成であり、機能単位の比較が必要。
6. **ブラウザ実機・ユーザー保存データの移行・外部Provider・PWAは未受入。** ソースやNodeテストのみで合格扱いしない。

## 6. Phase 0の次の監査タスク

- v4.26のHTML上の各操作要素・イベントリスナーを機能表へ対応付け、関数名だけでなく操作単位で網羅する。
- v5の全DOM操作・動的に生成されるボタンをイベント→Store/PlaybackManager→永続化まで追跡する。
- 旧バックアップの17項目について、変換後の値・損失・未解決ID・復旧方法をフィールド単位で定義する。
- Foundation 0〜33の履歴・成果物を利用可能なアーカイブと照合し、現行コードへの採否根拠を追跡する。
- 参考資料の横断調査を継続し、Phase別の採用・不採用理由を記録する。

**Phase 0は未完了。** このクロスウォークは実装計画の入力であり、機能採否の最終決定でも実装完了宣言でもない。


## Foundation 36 追記 — 操作接続レベルの照合

機能名とデータ項目だけでは、旧UIが実際に動作していたかを判定できないため、Foundation 36で操作要素→イベント→処理経路を別途調査した。v4.26の「現在のキューを保存」ボタンは関数定義があるもののイベント接続が見つからなかった。動的IDの操作も含む詳細は[`V426_OPERATION_PARITY_AUDIT.md`](V426_OPERATION_PARITY_AUDIT.md)を参照。
