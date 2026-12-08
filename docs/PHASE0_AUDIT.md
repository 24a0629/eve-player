# Phase 0 — 全体監査（継続中）

**Foundation 32〜43 / 更新日: 2026-12-07**  
**判定: 未完了。Foundation 31のPhase 0完了宣言は撤回。**

## 1. Phase 0の目的

Phase 0は、v4.26をそのままv5.00へ再現する段階ではない。v4.26・Foundation 0〜37の成果・現在のv5.00・外部参考資料を調べ、各要素をどう扱うかと担当Phaseを決める段階である。

削除・改変・統合・再設計・実装は、原則として担当Phaseで行う。Phase 0では現状把握・比較・評価・計画への割り振りを行い、既存実装を監査中に不用意に変更しない。

## 2. 調査対象とFoundation 32〜38の監査履歴

| 調査対象 | Foundation 32での状況 | 証拠資料 |
|---|---|---|
| v4.26配布ファイル | 10ファイルを静的調査 | `V426_FEATURE_INVENTORY.md` |
| v4.26画面・DOM | 11画面、199 IDsを抽出 | `V426_FEATURE_INVENTORY.md` |
| v4.26 JavaScript | 147個の名前付きfunction宣言を機能群別に整理 | `V426_FEATURE_INVENTORY.md` |
| v4.26保存データ | Local Storage 19キー、バックアップ17項目を整理 | `V426_DATA_SCHEMA.md` |
| Foundation履歴 | LibraryのFoundation 1および2〜31のアーカイブを比較 | `FOUNDATION_HISTORY_AUDIT.md` |
| 現行v5.00 | Foundation 31〜38で継続的にソース/テスト/READMEを静的監査 | 本書と各インベントリ |
| 外部参考資料 | 音楽以外も含む7資料を初回調査 | `REFERENCE_RESEARCH.md` |
| カタログ | v4.26とFoundation31の279曲ファイルが完全一致 | `phase0-audit.test.mjs` |

## 3. カタログ比較

| 項目 | v4.26 | Foundation 31 | 判定 |
|---|---:|---:|---|
| 曲数 | 279 | 279 | 一致 |
| MV・歌ってみた | 102 | 102 | 一致 |
| Topic音源 | 115 | 115 | 一致 |
| ニコニコ動画 | 62 | 62 | 一致 |
| ファイルSHA-256 | `a2d0800094e38c56876e12a9e651aac5daffe0755e0c2119ffc29baf754112b8` | 同左 | バイト単位一致 |

これは内蔵カタログの一致であり、v4.26のユーザー追加曲やLocal Storageの全データが移行済みという意味ではない。

## 4. Foundation 31の誤った完了判定を訂正

Foundation 31の監査資料はPhase 0を完了と記載していたが、次の不足があった。

- v4.26の関数・画面・DOM操作の完全なインベントリがなかった。
- バックアップ17項目と19個のLocal Storageキーの全体像・意味的変換状況が十分に整理されていなかった。
- Foundation 0〜34の成果物を履歴として比較していなかった。
- 外部参考資料の横断調査と、全Phaseでの継続調査ルールがなかった。
- v5.00側の現状とv4.26の各機能の対応を、静的実装・未実装・実機未検証に分けきれていなかった。

そのため、Foundation 31のPhase 0完了宣言は撤回し、Phase 0を継続する。

## 5. 機能の扱い方

各機能を次のいずれかに分類する。

- 継承：現在の仕組みを基本的に維持する。
- 改善：問題を直して引き継ぐ。
- 再設計：内部構造や操作方法から作り直す。
- 統合：複数機能を一つの体験・データモデルにまとめる。
- 削除：v5.00には引き継がない。
- 保留：必要性を判断するまで決めない。
- 新規追加：v4.26にない価値を作る。

この分類は採否の決定であり、実際の変更をPhase 0で行う指示ではない。削除・改変・統合・再設計は原則として担当Phaseで実施する。

## 6. 担当Phaseへの割り振り（暫定）

| Phase | 主な担当候補 |
|---|---|
| Phase 1 | モジュール/データ境界、保存方式、移行、バックアップ、ロールバック、PWA基盤 |
| Phase 2 | Provider、再生制御、キュー、履歴/統計、コレクションのデータ動作 |
| Phase 3 | 画面構成、検索/絞り込み、フォルダ、曲詳細、メモ、操作性、ナビゲーション |
| Phase 4 | Daily Pick、Radio Mode、Smart Playlist、Ambient Mixer、その他新機能の採否と実装 |
| Phase 5 | Eve世界観、配色、ロゴ、ビジュアル、アニメーション |
| Phase 6 | ブラウザ実機、YouTube/NicoNico、データ移行、PWA、互換性、公開判定 |

個々の項目は、調査が進んだ時点で複数Phaseに分けてもよい。

## 7. Foundation 32の作業範囲

- v4.26機能/画面/関数/保存データのインベントリ作成。
- Foundation 1〜31のアーカイブ・履歴の確認。Foundation 0の独立アーカイブは現Libraryで確認できていないことを明記。
- Foundation 31のREADME・監査資料にあったPhase 0完了記載を訂正。
- Foundation 31のビルドラベルが30のままだった点を32へ更新。
- 参考資料の初回横断調査と、各Phaseでの継続調査ルールを記録。
- アプリ機能の削除・改変・統合・再設計は行わない。

## 8. Phase 0完了条件

- [ ] v4.26の全画面・全操作・全機能をソースとREADMEの両方から照合し、未確認項目がない。
- [ ] v4.26の全保存キー・バックアップ項目・主要なネスト構造・検証制約を整理した。
- [ ] Foundation 0〜34の成果物を、利用可能な履歴資料と照合し、欠落・曖昧な番号を明記した。
- [ ] 現在のv5.00の全モジュール・UI・ストア・テストを棚卸しした。
- [ ] v4.26とv5.00の各機能の対応・未実装・部分実装・実機未検証を区別した。
- [ ] すべての機能に継承/改善/再設計/統合/削除/保留/新規追加の方針と担当Phaseがある。
- [ ] 参考資料を複数分野から調査し、今後の各Phaseでの継続調査方法が決まっている。
- [ ] 各Phaseへ割り振った作業項目がロードマップに反映されている。

## 9. Foundation 33での追加監査

Foundation 33では、v5.00の22 JavaScriptモジュール、DOMセレクター、Provider境界、保存キー、Service Worker、テスト範囲を静的調査した。詳細は `V5_INTERNAL_AUDIT.md` を参照。これによってPhase 0が完了したわけではない。


## Foundation 33 — v5.00 internal structure audit

Foundation 33 added `docs/V5_INTERNAL_AUDIT.md`. Static inspection covered 22 JavaScript modules, 67 unique HTML IDs, 61 distinct ID selectors referenced by the app (zero missing references), five primary navigation destinations, five customizable sections, provider boundaries, persistence keys, Service Worker cache behavior and test coverage.

This is a source-level audit only. It does not prove real browser operation, real YouTube playback, NicoNico playback, deployed Service Worker behavior, or migration of the user's actual localStorage. The Phase 0 exit criteria remain open. Findings are assigned to later implementation/release work; this Foundation did not remove, merge, redesign or behaviorally modify application features.


Foundation 33 automated test result: **93/93 passed**. JavaScript syntax checks and Service Worker app-shell path checks also passed. Browser/provider runtime verification remains outstanding.


## 10. Foundation 34 — v4.26 / v5.00 機能・データクロスウォーク

`V426_V5_FEATURE_CROSSWALK.md`を追加し、v4.26の主要機能をv5.00のHTML/JS/Store/移行コードへ対応付けた。旧バックアップ17項目のそれぞれについて、移行ペイロードへの保持と意味変換・画面利用を分離して記録した。

主な確認事項：
- 19個の旧Local Storageキーを移行候補/バックアップへ保持することは、19機能の復元を意味しない。
- 17個の旧バックアップ項目のうち、完全な意味変換・画面利用まで確認できたものはない。お気に入り/プレイリスト/設定に部分的な経路がある。
- NicoNico Providerは登録だけで、初期化時に未対応例外を返す。
- v5はv4.26の11画面を再現せず、5つの主要ナビゲーション領域へ再編されている。機能単位で比較する必要がある。
- バックアップ/復元の設計参考として、Microsoft Edge PWAストレージ資料、MDN、webutils、selfstore、IndexedDB Import/Exportを調査した。詳細は`REFERENCE_RESEARCH.md`。

Foundation 34は監査資料とテストのみを追加し、製品機能の削除・改変・統合・再設計は行っていない。Phase 0完了条件は未達のため、Phase 0を継続する。


## 11. Foundation 35 — UI操作経路監査

Foundation 35では、v5.00の操作をイベント→PlaybackManager/Store→永続化または画面更新まで静的に追跡した。`docs/UI_INTERACTION_TRACE.md`に主要操作と動的に生成されるコントロールの経路を記録。HTMLの67 IDと61個の一意なアプリIDセレクターに不一致はなかった。

後続Phaseへ送る課題として、初回再生前の音量適用、YouTube非同期エラー時の状態整合、500msタイマーの破棄、キュー一括追加時の繰り返し保存、コレクション専用バックアップの表示、旧お気に入りの読み取り専用状態、ネイティブprompt/confirmのUX、Provider共通タイムライン、保存境界の分散を記録した。

W3C WAI-ARIA APGのButton PatternとMDNのDOM events / addEventListener資料を調査し、キーボード操作・トグル状態・リスナー破棄を今後の受入/設計基準候補として記録した。

Foundation 35の自動テストは**99/99成功**。これはソースレベルの検査であり、ブラウザ実機、支援技術、YouTube実再生、モバイル、PWA、実ユーザーデータ移行の合格を意味しない。製品機能とデータ形式は変更しておらず、Phase 0は継続中。


## 12. Foundation 36 — v4.26操作単位パリティ監査

`docs/V426_OPERATION_PARITY_AUDIT.md`でv4.26の静的操作要素、イベント接続、主要機能をv5.00と意味単位で比較した。v4.26の保存キュー作成ボタンはHTMLと関数定義が存在するが、イベント接続が見つからず、表示だけでは機能実装済みと扱えないことを確認。Ambient Mixerの個別操作はテンプレート文字列で登録されるため、動的IDを考慮した監査が必要。

v4.26の機能を一律にv5へ復元する判断はしていない。前曲、再生設定の意味差、速度/フェード、スリープタイマー、Smart Playlist、Radio、Ambient Mixer、曲メモ、フォルダ、全体バックアップ等を後続Phase候補へ割り当てた。Foundation 36の自動テストは105/105成功。ブラウザ実機・支援技術・Provider・実データ移行は未検証であり、Phase 0は継続。


## 13. Foundation 37 — 保存データ・移行フィールド監査

Foundation 37では、v4.26のバックアップ17項目の実フィールド形状を、v5.00の移行検査・正規化・設定/再生/コレクションStoreと照合した。主な発見は、v4.26の設定値が`settings.volumeLevel`/`settings.repeatMode`/`settings.shuffleEnabled`にあるのに、v5の`PreferencesStore.importLegacy()`が`settings.volume`や`playback.repeatMode`等を参照しており、実スキーマの値が新設定に反映されないこと。履歴・統計・キュー・保存キューにも旧新のデータ形状差があり、旧データを`userData`に保持するだけではランタイムStoreへ復元されない。詳細は`V426_V5_DATA_MIGRATION_AUDIT.md`。

nullableな`tracks`/`playback`/`dailyPick`/`ambient`値とスキャナーの配列/オブジェクト型検査差も、通常経路ではキー削除として表れることを注記したうえでエッジケースに記録。MDN/W3CのIndexedDB transaction/rollback資料を調査したが、採用決定はしていない。製品ロジックは変更せず、Node.js監査テストで再現可能な差分を記録した。Foundation 37の自動テストは110/110成功。実ブラウザ・Provider・PWA・ユーザー実データの移行/復旧は未受入。Phase 0は継続。

## 14. Foundation 38 — データ損失・変換可能性監査

`docs/V426_V5_DATA_RECONCILIATION.md`を追加し、旧バックアップ17項目を直接変換可能・情報損失あり・現行機能の受け皿なしに分類した。v4.26とv5.00の内蔵カタログは279レコードすべて完全一致したが、v4.26の保存曲配列はユーザー追加曲を含む可能性があり、v5 Catalogへ自動統合されない。履歴の再生日時は旧データに存在しないため復元できず、統計の日別/曲別詳細も現行v5形式には完全に格納できない。

また、旧`repeatMode: once`は一度だけ同じ曲を再生してから次曲処理へ進む動作で、v5の`off/all/one`に同等値がない。プレイリストの説明・フォルダ・固定・日時などが現行Storeの取込で落ちることもテストで確認した。v4.26 `playback`のデータスキーマ説明が設定値を含むように誤記されていたため、実際の保存処理に合わせて「前回再生曲メタデータ」へ訂正した。

Dexieのversioned upgrader/transaction資料を調査したが、IndexedDB採用は未決定。Foundation 38は監査資料・テスト・文書・ビルドラベルのみを更新し、製品ロジックは変更していない。自動テストは119/119成功。ブラウザ実機、Provider、PWA、実ユーザーデータ移行/復旧は未受入。Phase 0は継続。



## 15. Foundation 39 — 移行失敗・復旧耐性監査

`MIGRATION_FAILURE_RECOVERY_AUDIT.md`を追加し、移行の読取・バックアップ・payload・schema marker・rollback・再実行の異常系をFault Injectionで検査。主な問題は、rollback処理の失敗を握りつぶして成功したかのようなエラーを返すこと、読取側がschema markerを確認しないこと、古いcandidateの適用、既存backupの無確認上書き、backupのユーザー向けrestore経路がないこと。容量不足時の例外処理とIndexedDB transaction rollbackの参考資料も追加した。

Foundation 39では製品の移行・保存・再生ロジックを変更していない。異常系テスト9件を追加し、自動テストは128/128成功。ブラウザ強制終了、実ブラウザQuotaExceededError、複数タブ競合、実ユーザーデータ復元は未検証。Phase 0は継続。


## 16. Foundation 40 — 保存基盤・複数タブ整合性監査

`STORAGE_ARCHITECTURE_AUDIT.md`を追加し、現行のlocalStorage Store境界とタブ間競合をソース追跡した。Storeは起動時に読み込んだ値をメモリに保持してからキー全体を書き戻すため、別タブで更新された値を古いsnapshotで上書きする可能性がある。アプリコードに`storage`イベント、`BroadcastChannel`、`navigator.locks`の明示利用は確認できなかった。これらはそれぞれ通知・メッセージング・排他制御であり、DB transactionや競合解決の代わりではない。

localStorageは小さな設定値向け、IndexedDBは複数Storeのtransactionを必要とするユーザーデータ向けの候補として比較。async API化、schema upgrade、Quota/abort、バックアップ/復元、ブラウザ実機検証を含めた判断が必要なため、IndexedDB採用は未決定。full backup、migration snapshot、通常保存を別責務とした。製品ロジックは変更せず、監査テスト5件を追加。自動テストは133/133成功。実ブラウザの複数タブ競合・Quota・IndexedDB・復元は未検証。Phase 0は継続。

## 17. Foundation 41 — バックアップ形式・復元プロセス監査

`docs/BACKUP_RESTORE_AUDIT.md`を追加し、v4.26の全体バックアップ17項目とv5.00の現行コレクション専用バックアップをソース比較した。v5.00の出力対象は`CollectionStore`の`version/favorites/playlists`に限られ、設定・保存キュー・履歴・統計等を含むfull backupではない。v5のインポートはcollection payloadを置換するが、ファイルサイズの事前制限、プレビュー、復元前安全スナップショット、read-back検証はない。

v4.26は全17項目と2 MiBのファイル上限を持つ一方、復元は複数Local Storageキーを順次書き込み、事前スナップショットやmulti-key rollbackを持たない。したがって旧版のcoverageは参考にするが、復元方式をそのまま継承しない。

将来形式のversioned envelope/section manifest、入力検証、プレビュー、replace/merge semantics、安全スナップショット、commit、read-back検証、クラッシュ後recoveryを要件化。File API・object URL・SubtleCrypto digest・OWASPのuntrusted input原則を調査し、plain SHA-256 digestは改ざん認証や暗号化ではないことを明記した。製品ロジックは変更せず、Node静的監査テストを追加。自動テストは139/139成功。ブラウザの実ファイル操作・復元失敗・実ユーザーデータ復元は未検証。Phase 0は継続。



## 18. Foundation 42 — v5.00保存データ全体棚卸し

`V5_DATA_INVENTORY_FOUNDATION42.md`を追加し、Foundation 41の実ソースから現行v5の9個の保存/移行キー、19個の旧キー、配布カタログ、実行時一時状態、派生データを分類した。PreferencesStore、CollectionStore、SavedQueueStore、PlaybackManagerの実際の保存形状を照合し、設定/テーマ/セクション配置、お気に入り/プレイリスト、保存キュー、NEXT UP、履歴、統計を区別した。

旧`user_data`にraw payloadが残っていることと、現行v5のruntime storeへ意味的に変換されていることは別である。favorites/playlistsと一部preferencesには部分的な取り込み経路があるが、legacy tracks/history/statistics/queue/savedQueues/notes/dailyPick/radio/smartRules/smartSort/ambient等は完全なruntime restoreが確認できない。内蔵カタログ279件は配布アセットであり、legacy user-added tracksはraw payloadに残っていても現行Catalogへ統合されない。

Pocket CastsのOPMLと診断DB export、Obsidianのvault構造、RFC 8216のplaylist仕様を横断参考として追加。将来full backupに含めるセクション候補と、queue/history/statsの復元方針、旧データ保持の必要性を分類した。製品機能変更なし。静的監査テスト7件を追加し、合計146/146成功。実ブラウザ、実ユーザーデータ、実際の復元は未検証。Phase 0継続。


## 19. Foundation 43 — バックアップ対象・復元方針監査

`BACKUP_SECTION_POLICY_FOUNDATION43.md`を追加し、Foundation 42の現行保存データ棚卸しを、バックアップ優先度とセクション別復元方針へ展開した。設定・コレクション・保存キューは重要なユーザーデータ、NEXT UP・履歴・統計は個人記録/セッション継続データ、旧データは互換アーカイブ、移行スナップショットは別管理の復旧材料、内蔵カタログ/アプリ資産は再取得可能な配布データ、Providerや再生中状態は一時状態として分離した。

将来の復元はセクション単位の置換を基本候補とし、未収録セクションと明示的な空セクションを区別する。履歴・統計の自動マージは重複判定の問題があるため保留。NEXT UPの復元は自動再生しない。未照合ID・旧ユーザー追加曲・未変換旧データを黙って捨てない。

Mozilla Firefoxのアプリ固有バックアップと他ブラウザへ移すHTML export、Google Takeoutのデータ別形式、Obsidianの「同期はバックアップではない」という説明を横断参考に追加した。採用したのは概念上の原則であり、各サービスの機能や同期機能をそのまま導入する決定ではない。

Foundation 43は方針文書と静的テストのみを追加し、製品の保存・移行・再生・UI機能は変更していない。ブラウザでの実復元、クラッシュ回復、実ユーザーデータ検証は未実施。Phase 0は継続。


## 20. Foundation 44 — ユーザー追加曲・旧ライブラリ移行監査

Foundation 32のv4.26アーカイブ内の実ソースを再確認し、`eve_player_v2_tracks`が内蔵曲だけでなく、ユーザー追加曲を含む`songs`配列全体を保存していたことを確認した。v4.26の追加操作はYouTube/NicoNicoの動画IDを受け取り、汎用タイトル・`category:"追加"`・`platform`を持つレコードを追加して保存する。起動時は保存済み配列を読み込み、新しいNicoNico内蔵曲を追加し、`platform:id`で重複を除外していた。

v5.00は旧`tracks`をraw移行ペイロードに保持するが、runtime Catalogは配布カタログ279曲から構築され、旧ユーザー追加曲を統合しない。現行UIにも旧版と同等の追加フォームはない。旧データの保持と再生可能な曲としての復元を区別し、provenance欠如、provider/IDの複合識別、旧メタデータ差、追加日時不在、未照合/再生不可報告を記録した。詳細は[`docs/USER_TRACK_MIGRATION_AUDIT_FOUNDATION44.md`](USER_TRACK_MIGRATION_AUDIT_FOUNDATION44.md)。

MusicBeeのM3U/M3U8・相対パスの説明を、外部へ持ち出すplaylistとアプリ固有データの差を考える参考として追加した。ただしEVE PLAYERはremote video IDを参照するため、ローカルファイルパスを使うM3Uの仕様は直接採用しない。製品ロジック変更なし。7件の静的監査テストを追加。実ユーザーデータ、ブラウザ、YouTube/NicoNicoの可用性・再生は未検証。Phase 0は継続。


## 21. Foundation 45 — Provider別Track ID識別・検証監査

`docs/PROVIDER_TRACK_ID_VALIDATION_FOUNDATION45.md`でv4.26のYouTube/NicoNico URL抽出、Provider推定、重複判定と、v5.00のPlaybackManager/Provider/Artwork/MigrationのID判定を比較した。旧版は一部YouTube URL抽出後に共通ID検証を再適用せず、v5.00はYouTube ID判定式が複数箇所で異なる。ProviderはID形状から推定され、NicoNico Providerは実機検証待ち。

将来の識別キー候補を`{provider, id}`とし、Provider別allowlist検証、抽出後の再検証、重複規則、配列/文字列上限、未対応/不正recordの隔離、原本archive保持を提案した。形式上の妥当性とruntime再生可否は分離する。OWASP/MDNの入力検証原則を参考にしたが、Provider固有仕様の確定・実装はしていない。製品ロジック変更なし。Foundation 45の静的監査テストを追加。実ブラウザ・実Provider・実ユーザーデータ移行は未検証。Phase 0は継続。
