# EVE PLAYER 参考資料調査ログ — Phase 0 初回横断調査

**調査日:** 2026-12-07  
**方針:** 有名な音楽ストリーミングサービスや「音楽プレイヤー」という分類だけに限定しない。異なる分野から、設計原則・操作体験・データ管理の発想を学ぶ。ここに挙げた内容は採用決定ではない。

## 1. 参考対象

| 分野 | サービス/資料 | 参照先 | 今回注目した考え方 | EVE PLAYERへの応用候補 |
|---|---|---|---|---|
| ポッドキャスト | Pocket Casts — Queue | https://support.pocketcasts.com/knowledge-base/playing-episodes-and-managing-your-queue/ | Up Nextの並べ替え、複数選択、まとめて移動/削除、キューの一括ソート | NEXT UPの一括操作、複数選択時のアクション設計、キュー操作の一貫性 |
| ゲームライブラリ | Steam Library | https://store.steampowered.com/libraryupdate | Dynamic Collections、タグとフィルターによる自動コレクション、棚のカスタマイズ | Smart Playlistやライブラリのビュー・コレクション設計 |
| データベース/知識管理 | Notion — Views, Filters, Sorts & Groups | https://www.notion.com/help/views-filters-and-sorts | 同じデータを複数ビューで見せ、ビューごとにフィルター/ソート/グループを保持 | 同じ曲コレクションに複数の表示方法を提供する設計 |
| データベース/知識管理 | Notion — Relations & Rollups | https://www.notion.com/help/relations-and-rollups | 異なるデータ群を関係付け、双方向に関係をたどれる | お気に入り・プレイリスト・保存キューを曲IDで連携させる設計 |
| メディア管理 | Plex — Library View | https://support.plex.tv/articles/200392126-using-the-library-view/ | メディア種別に応じたライブラリ階層、アーティスト/アルバム/曲などの見せ方 | 曲・カテゴリ・コレクションの情報階層と一覧設計 |
| ローカルメディアプレイヤー | VLC for Android — Audio Explorer | https://docs.videolan.me/vlc-user/android/3.X/en/audio/audio_explorer.html | アーティスト/アルバム/曲/ジャンルの複数ビュー、キューへ追加/次に挿入、情報表示 | キュー操作の粒度、ライブラリの分類・並べ替え |
| ローカルメディアプレイヤー | VLC for Android — General Settings | https://docs.videolan.me/vlc-user/android/3.X/en/more/settings/general_settings.html | メディアライブラリの対象フォルダ、再スキャン、履歴等の設定 | 将来ローカル音源対応を検討する場合のライブラリ管理参考 |

## 2. 今回の暫定的な学び

- **コレクションは固定リストだけでなく、条件から生成するビューにもできる。** SteamのDynamic CollectionsとNotionのフィルター/ビューは、Smart Playlistの再評価に使える。
- **同じデータに複数のビューを用意できる。** Notionのビュー概念は、曲データを重複保存せず、一覧/カード/分類別表示を切り替える設計の参考になる。
- **キューは単純な配列操作だけでなく、複数選択・一括移動・一括削除・ソートを含む操作モデルとして設計できる。** Pocket CastsはNEXT UPのUXを考える参考になる。
- **コレクション間の関係を明確にすると再利用しやすい。** NotionのRelationsの考え方は、同じ曲をお気に入り・複数プレイリスト・保存キューから参照する設計に応用できる。
- **メディアライブラリの情報階層は、音楽だけの慣習に限らない。** Plex/VLCは、検索・分類・複数の視点・メタデータ表示の参考になる。

## 3. 採用判断

今回の調査だけで機能採用は決定しない。採用候補は各担当Phaseで、EVE PLAYERの規模、YouTube/NicoNicoという外部プロバイダー依存、ブラウザ保存の制約、保守コスト、操作の分かりやすさを考慮して再評価する。

## 4. 継続調査ルール（全Phase共通）

各Phaseでその目的に合う分野を改めて調べる。参考資料の名前・URL・確認日・観察した仕組み・応用候補・採否と理由を記録する。参考対象は有名サービスに限定せず、オープンソース、ニッチなアプリ、デスクトップ/モバイル/Web、異分野の設計資料も含める。

- Phase 0：広い分野を横断し、発想の候補を集める。
- Phase 1：アーキテクチャ、データ保存、移行、バックアップ、エラー処理。
- Phase 2：再生エンジン、Provider、キュー、ライブラリ、コレクション。
- Phase 3：UX、ナビゲーション、検索、アクセシビリティ、操作パターン。
- Phase 4：異分野の新機能、個人化、コレクション連携。
- Phase 5：ビジュアルデザイン、タイポグラフィ、色彩、モーション、ブランド表現。
- Phase 6：品質基準、ブラウザ互換性、性能、PWA、公開・復旧手順。

## Foundation 34 — Local-first data portability / backup design

**調査日:** 2026-12-07  
**今回の焦点:** v4.26からの移行・バックアップを、単なる値の保持ではなく「検証・意味変換・復元・失敗時の復旧」まで含むユーザーデータの可搬性として評価する。

| 参考資料 | 分野 | 確認した考え方 | EVE PLAYERへの示唆 | 採否 |
|---|---|---|---|---|
| [Microsoft Edge PWA — Store data on the device](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/how-to/offline) | PWA / ブラウザストレージ | Web StorageとIndexedDBの用途・同期性・データ規模の違いを説明。IndexedDBは構造化データや大きなデータに向く | Phase 1で保存方式を決める際、現在のlocalStorage利用を機械的に全置換せず、データ量・同期性・失敗時の扱いで選ぶ | 判断軸として採用。IndexedDB移行を即決しない |
| [MDN — Client-side storage](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Client-side_APIs/Client-side_storage) | Web標準 / ブラウザ保存 | Web Storage、Cache API、IndexedDBなどを用途別に整理 | 楽曲カタログ、設定、再生履歴、Service Workerキャッシュを同一の保存領域として扱わない | 概念整理として採用 |
| [webutils](https://github.com/McIndi/webutils) | OSS / 複数ツールのローカルデータ管理 | エクスポート前の選択、インポート時の検証とプレビュー、書き込み失敗時のロールバック、バックアップ鮮度の可視化 | EVE PLAYERでも移行前の内容確認、バックアップの存在/日時、復元結果のレポートがユーザーに分かる設計が候補 | UIパターンを候補採用。実装はPhase 1/6で判断 |
| [selfstore](https://selfstore.dev/) / [GitHub](https://github.com/selfstoredev/selfstore) | OSS / Local-first storage | IndexedDBを作業領域にし、ポータブルなZIPバックアップ、文書化された形式、継続的なテストを重視 | バックアップ形式を長期互換にすること、テストベクター、バージョン互換性の明示が重要 | 原則を参考にする。ライブラリ採用・暗号化・同期は現段階で決定しない |
| [IndexedDB Import/Export](https://github.com/AOSSIE-Org/IndexedDB-Import-Export) | OSS / データ移送 | スキーマ情報付きのエクスポート、型を保つシリアライズ、overwrite/mergeの選択肢を提供 | 将来のバックアップは「全置換」だけでなく、重複・不明ID・マージ方針を明示する必要がある | 設計論点として採用。実装方式は保留 |

### Foundation 34での結論

- 移行前バックアップ、データ検証、インポートプレビュー、復元後レポート、ロールバックは別々の要件として扱う。
- バックアップ形式は、将来のバージョンでも読み戻せるようスキーマバージョンと互換方針を明文化する。
- localStorageからIndexedDBへの変更は目的ではない。保存データの性質と実測に基づきPhase 1で決める。
- 他製品の同期・暗号化・クラウド連携はEVE PLAYERの現要件ではないため、今回の採用範囲に含めない。


## Foundation 35 — UI interaction, accessibility, and listener lifecycle

**調査日:** 2026-12-07  
**今回の焦点:** UI操作の経路監査に合わせ、キーボード操作・トグル状態の伝達・イベントリスナーの破棄方法を、音楽プレイヤー以外の標準資料から確認する。

| 参考資料 | 分野 | 確認した考え方 | EVE PLAYERへの示唆 | 採否 |
|---|---|---|---|---|
| [W3C WAI-ARIA APG — Button Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) | アクセシビリティ / 操作パターン | ネイティブボタンのEnter/Space操作、明確な名前、トグルボタンの`aria-pressed`の扱い | 再生/停止/シャッフル/リピートなどの状態表示とキーボード受入テストに利用 | 受入基準として採用。現状コードの適合は実機・支援技術で別途確認 |
| [MDN — DOM events](https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Events) | Webプラットフォーム / イベント管理 | `AbortSignal`をイベントリスナーに渡し、`AbortController.abort()`で複数リスナーをまとめて解除できる | 将来の画面再初期化・ライフサイクル破棄時に、リスナーの後始末を統一する候補 | Phase 1/3で採用可否を判断。現状実装は変更しない |
| [MDN — EventTarget.addEventListener()](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener) | Web API / イベント登録 | 匿名関数を繰り返し登録すると別々のリスナーとして扱われる。`signal`による解除も可能 | 動的DOM再描画・アプリ再初期化時に重複リスナーを作らない設計が重要 | ライフサイクル設計の判断材料として採用 |

### Foundation 35での結論

- UI操作は、クリックできることだけでなく、キーボード操作・状態の伝達・フォーカスの移動まで受入項目に含める。
- `AbortController`によるリスナー一括解除は、現行コードの破棄処理を設計する際の有力候補。ただし、Foundation 35では導入していない。
- ネイティブ`button`と`input`を多く使っていることは良い出発点だが、`prompt()`/`confirm()`を含む全操作のアクセシビリティを保証するものではない。


## Foundation 36 — Pointer / slider / file-input interaction

**調査日:** 2026-12-07  
**今回の焦点:** v4.26のドラッグ/スワイプ操作とv5.00の上下ボタン操作を比較し、range入力やファイル読み込みを含む受入観点を整理。

| 参考資料 | 確認した考え方 | EVE PLAYERへの示唆 | 採否 |
|---|---|---|---|
| [W3C WAI-ARIA APG — Slider Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) | range操作の矢印/Home/Endキー、ラベルと値の伝達。タッチ支援技術での操作確認も警告 | seek/volumeはマウスだけでなくキーボードとタッチ支援技術を受入テストする | 受入基準候補として採用 |
| [W3C Pointer Events](https://www.w3.org/TR/pointerevents/) | `touch-action`がスクロール/ズームとの競合を制御し、pointer captureがポインター追跡を補助 | ドラッグ/スワイプを再導入する場合、`pointercancel`・スクロール競合・代替操作も確認する | 技術判断材料として採用。現時点でドラッグ復活は決定しない |
| [MDN — touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action) | ブラウザがスクロールを引き受けるとpointerイベント列が`pointercancel`で終わる場合がある | v4.26の`pan-y`指定を単にコピーせず、端末で縦スクロールと横スワイプの共存を試験する | 実機テスト観点として採用 |
| [MDN — Using files from web applications](https://developer.mozilla.org/en-US/docs/Web/API/File_API/Using_files_from_web_applications) | ユーザーが選択したFileを`input[type=file]`のchange等で読み込む | 全体バックアップを再設計する際、ファイル選択・形式/サイズ検証・プレビュー・失敗時の結果表示を一連のUXとして設計する | Phase 1/6の設計候補 |

### Foundation 36での結論

- v5.00の上下ボタン方式は、ドラッグ/スワイプと異なる操作手段として維持・評価する価値がある。どちらが優れるかはPC/スマートフォン/キーボード操作で比較して決める。
- range入力とファイル入出力は、コントロールが存在するだけでは十分でない。値の意味、キーボード、タッチ、エラー時の復帰を含む受入条件が必要。
- 参考資料は実装採用の命令ではなく、各担当Phaseの設計・テスト判断材料とする。


## Foundation 37 — local data migration / transaction atomicity

**調査日:** 2026-12-07  
**対象:** 保存データの複数項目更新、移行時の中断/rollback、スキーマ更新

| 参考資料 | 確認した考え方 | EVE PLAYERへの示唆 | 採否 |
|---|---|---|---|
| [MDN — Using IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB) | object storeを対象にread/write transactionを作り、関連操作をまとめる。失敗/abortやschema upgradeの流れを扱う | 全体バックアップ/復元、複数Store間の整合性、移行失敗時の切り戻しを設計する際の比較材料 | 参考として採用。IndexedDBへの移行自体は未決定 |
| [MDN — IDBDatabase.transaction()](https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/transaction) | transaction scope/mode/durabilityを選び、必要なobject storeに限定して操作する | 保存責任境界を定義し、無関係なデータまで一括更新しない設計の参考 | 参考として採用。実装変更なし |
| [W3C — Indexed Database API 3.0](https://www.w3.org/TR/IndexedDB/) | transactionは複数データ操作のatomicな変更を表し、abort時には変更を取り消す | 移行プレビュー後の適用・ロールバック要件を明確化する | 参考として採用。現在のLocal Storage方式を置き換える決定ではない |

### Foundation 37での結論

- 移行処理では「入力検証」「変換」「プレビュー」「適用」「復旧」を分けて設計する必要がある。
- 複数のデータ領域をまとめて更新する将来案では、transaction境界と失敗時の全体rollbackを比較する。
- IndexedDBは有力な比較対象だが、EVE PLAYERの規模・PWA要件・運用コストを含めて担当Phaseで評価する。Foundation 37では導入していない。


## Foundation 38 — Versioned schema migration and data conversion contracts

**調査日:** 2026-12-07  
**今回の焦点:** 旧データの変換で情報を捨てないこと、スキーマ変更を段階化すること、同じ移行を再実行しても重複しないこと。

| 参考資料 | 分野 | 確認した考え方 | EVE PLAYERへの示唆 | 採否 |
|---|---|---|---|---|
| [Dexie — Version](https://dexie.org/docs/Version/Version) | Local-first / IndexedDB schema evolution | versionごとにschemaとupgraderを宣言し、既存データを新形式へ変換する。既に配布したupgraderを安易に書き換えない | 旧形式からの変換を明示的なバージョン段階として管理し、実行済みの移行手順を再現可能にする | 原則を参考採用。Dexie採用は未決定 |
| [Dexie — Design](https://dexie.org/docs/Tutorial/Design) | データベース設計 / migration | 古いversionから順にupgrade関数を実行し、upgrade transactionが失敗した場合はrollbackする | migrationを検査・正規化・プレビュー・commitに分け、途中失敗で半端なデータ状態を残さない | 設計観点を採用候補 |
| [Dexie — Transaction](https://dexie.org/docs/Transaction/Transaction) | Transaction API | read-only/read-write transaction、complete/abort/errorを明示的に扱う | 複数Storeを同時更新する場合の一貫性・rollback条件を設計する | 比較資料として採用 |

### Foundation 38での結論

- 移行結果は「変換済み件数」だけでなく、未照合・保持のみ・情報損失・変換不能の各件数をユーザーに示す必要がある。
- 不明な再生日時を現在時刻で埋めるなど、見た目を整えるための値の捏造はしない。
- 同じ移行の再実行による二重登録を防ぐため、冪等性・移行ID・commit状態の設計が必要。
- IndexedDB/Dexieは比較対象であり、現行Local Storageを置き換える判断は後続Phaseで行う。


## Foundation 39 — Failure recovery, quota and transaction boundaries

- [MDN — Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria): Web Storage quota and `QuotaExceededError`; `navigator.storage.estimate()` is an estimate, not a guarantee.
- [MDN — Storage.setItem()](https://developer.mozilla.org/en-US/docs/Web/API/Storage/setItem): `setItem()` exceptions when storage is full.
- [MDN — Using IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB): transaction completion/abort and rollback behavior.
- [MDN — IDBTransaction.abort()](https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/abort): abort rolls back changes associated with a transaction.

### Foundation 39での結論

Local Storageの複数キー更新には、現行コード上、複数キーをまとめたtransaction境界がない。現行の手動rollbackはrollback自身が失敗する場合の報告が不十分。IndexedDBのtransactionは比較候補になるが、Quota/I/O/ブラウザ終了時のabortを前提にcomplete/abortを扱う必要があり、採用は未決定。バックアップ世代管理・復元UI・commit marker整合性・source fingerprintも保存基盤/移行Phaseで決める。


## Foundation 40 — Storage architecture and cross-tab coordination

**調査日:** 2026-12-07  
**焦点:** localStorageの同期性、IndexedDB transaction、複数タブ連携、Quota/eviction

| 参考資料 | 確認した考え方 | EVE PLAYERへの示唆 | 採否 |
|---|---|---|---|
| [MDN — Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API) | localStorage/sessionStorageは同期APIで、処理がメインスレッドをブロックし得る | 大きなJSONや頻繁な書込みの主保存先には不利 | 判断材料として採用 |
| [MDN — Using IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB) / [W3C IndexedDB 3.0](https://www.w3.org/TR/IndexedDB/) | transaction scope、complete/abort、複数object storeのatomic更新 | collections/history/migrationのcommit境界候補 | 有力候補。採用は未決定 |
| [MDN — storage event](https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event) | 他ドキュメントのlocalStorage更新通知。書込元自身には発火しない | UI再読込通知には使えるが、排他制御ではない | 補助策として評価 |
| [MDN — Broadcast Channel API](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API) | 同一originのcontext間メッセージ。意味や競合処理はアプリ側定義 | 変更通知・タブ状態通知に使える | 補助策として評価 |
| [MDN — Web Locks API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API) | 同一originのtab/worker間でnamed lockを取得 | migration/export等のmulti-step操作の排他候補 | 対応状況とfallbackを含め後続評価 |
| [MDN — Storage quotas and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), [estimate()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/estimate), [persist()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist) | best-effort/persistent区分、推定quota、persist要求の可否 | 容量表示は目安。exportを残し、保存成功を保証と誤認させない | 設計要件として採用 |

### Foundation 40での結論

- 保存APIの選択とタブ間整合性は別々に設計する。
- localStorageのstorage eventやBroadcastChannelは通知、Web Locksは排他制御、IndexedDB transactionはDB内atomic更新であり、役割を混同しない。
- IndexedDBは有力だが、現行Store APIの非同期化と移行・復元設計が必要なため、このFoundationでは導入しない。
- localStorageとIndexedDBをまたぐ単一transactionは作れない。移行はsource snapshot、target write/verify、commit marker、legacy retentionの段階protocolが必要。
- 実際の2タブ競合、Quota、IndexedDB abort、browser evictionは未検証。

## Foundation 41 — Backup format, local file handling and integrity

**調査日:** 2026-12-07  
**焦点:** portable backup envelope、untrusted JSON import、file size、download URL lifecycle、digest limitations

| 参考資料 | 確認した考え方 | EVE PLAYERへの示唆 | 採否 |
|---|---|---|---|
| [MDN — File API](https://developer.mozilla.org/ja/docs/Web/API/File_API) | File metadata includes byte size/type; user-selected files can be read asynchronously | Parse前にsize上限を検査し、全体を読む前の拒否を可能にする | 入力要件として採用 |
| [MDN — Using files from web applications](https://developer.mozilla.org/ja/docs/Web/API/File_API/Using_files_from_web_applications) | Blob object URLs should be released when no longer needed | Current immediate revoke after click needs browser download timing verification | 実機検証項目として採用 |
| [MDN — SubtleCrypto.digest()](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest) | SHA-256 is available in secure contexts; digest consumes the full input in memory and has no streaming input | Optional corruption check, but large-file memory cost and exact byte canonicalization must be defined | Candidate only; not a security signature |
| [OWASP — File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) | File metadata is untrusted; enforce size and content validation | Local JSON restore should validate envelope and allow-listed nested schema; extension/MIME alone is insufficient | General principle adopted; server-upload controls not directly applicable |

### Foundation 41 conclusions

- A collection export must not be labelled as a full application backup.
- A backup format needs a stable identity, independent format version, section manifest, counts and explicit omitted-section semantics.
- Validate size and structure before any mutation; show a preview and define replace/merge behavior per data domain.
- Keep a verified pre-restore snapshot, commit related stores atomically where the selected backend permits it, read back the result and provide recovery for interrupted restores.
- A plain SHA-256 digest can detect accidental corruption if the expected digest is trusted, but does not authenticate a file when an editor can recompute the digest. It is not encryption.
- Encryption, signing, cloud backup, final section inventory and exact size limits remain undecided.



## 5. Foundation 42 — Data portability and backup scope

**調査日:** 2026-12-07  
**焦点:** 音楽/Podcastアプリの部分エクスポート、アプリ診断データ、ローカルファイルベースのデータ管理、playlist interchange

| 参考資料 | 分野 | 確認した考え方 | EVE PLAYERへの示唆 | 採否 |
|---|---|---|---|---|
| [Pocket Casts — OPML Export](https://support.pocketcasts.com/knowledge-base/opml-export/) / [Import](https://support.pocketcasts.com/knowledge-base/opml-import/) | Podcast / portability | OPMLは購読フィードを他アプリへ移すための範囲を限定した形式。Importでは他アプリのfolder/categoryが移らない場合がある | partial exportは対象範囲と非対応メタデータを明示する。EVEのcollection-only exportもfull backupと誤認させない | 原則を参考採用。OPML非対応 |
| [Pocket Casts — Exporting the App Database](https://support.pocketcasts.com/knowledge-base/exporting-the-app-database/) | App diagnostics | 診断用DB exportはend-user account-data exportと異なる | raw DB/snapshotとユーザーが別アプリへ持ち出せるportable backupを分ける | 用語/責務分離を参考採用 |
| [Obsidian — How Obsidian stores data](https://obsidian.md/help/data-storage) | Local-first knowledge app | ノートはvault内のMarkdownファイル、アプリ設定は`.obsidian`フォルダに分離 | user-authored dataとapp-specific configurationでbackup policyを分ける | 構造の考え方を参考。filesystem vaultは未採用 |
| [RFC 8216](https://www.rfc-editor.org/rfc/rfc8216.html) | Playlist format | M3U由来のplaylist syntaxとUTF-8等の構造規則 | 将来、track referenceだけをportable playlistとして出す可能性。ただしprovider ID/metadata mappingが必要 | 比較資料のみ。M3U機能未採用 |

### Foundation 42での結論

- Portable playlist export、アプリ全体のbackup、診断snapshotは目的が異なるため、別々に定義する。
- ユーザー作成データとアプリ配布アセットを分離し、内蔵カタログはアプリ/カタログ版で識別する。
- export scopeはmanifestで明示し、含まれないfolder/metadata/legacy fieldsを空データとして黙って扱わない。
- ここでの参考は設計材料であり、OPML/M3U/Obsidian形式の採用決定ではない。


## Foundation 43 — backup portability and restore semantics

**調査日:** 2026-12-07  
**焦点:** エクスポートとアプリ固有バックアップ、置換とマージ、同期とバックアップの違い。

| 参考資料 | 分野 | 確認した考え方 | EVE PLAYERへの示唆 | 採否 |
|---|---|---|---|---|
| [Firefox — Export bookmarks to HTML](https://support.mozilla.org/en-US/kb/export-firefox-bookmarks-to-backup-or-transfer) | ブラウザ/データ可搬性 | HTML exportは他ブラウザへの移行向け、JSON backupはFirefox内復元向け | 汎用エクスポートとEVE PLAYER専用フルバックアップは別形式/別目的にする | 概念を採用。Firefox形式は不採用 |
| [Firefox — Restore bookmarks from backup](https://support.mozilla.org/en-US/kb/restore-bookmarks-from-backup-or-move-them) | ブラウザ/復元UX | JSON restoreは現在データを置換し、HTML importはマージ用途として分けて説明 | 置換とマージを別操作として明示し、誤操作を避ける | 原則を採用。UIは独自設計 |
| [Firefox Backup](https://support.mozilla.org/en-US/kb/firefox-backup) | アプリバックアップ | 同期とは別にバックアップファイルを作り、新端末セットアップ時に復元 | オフデバイスに保存されたファイルをバックアップと呼ぶ。同期をバックアップと誤認させない | 原則を採用。Sync機能は不採用 |
| [Google Takeout](https://support.google.com/accounts/answer/3024190) | 大規模データ可搬性 | データ種類により適した形式が異なり、アーカイブ生成中の更新は含まれない場合がある | ドメイン別形式とエクスポート時点/一貫性の明示 | 設計論点として採用。依存なし |
| [Obsidian — Back up your files](https://obsidian.md/help/backup) | Local-first知識管理 | 同期は変更を伝播するが、独立したバックアップとは異なる | 将来同期を検討しても、独立バックアップを別要件として持つ | 原則を採用。クラウド同期は不採用 |

### Foundation 43の判断
- エクスポート/バックアップ/同期は同義語として扱わない。
- 「置換」と「マージ」はデータ領域ごとの意味を定義してから提供する。
- アーカイブ生成時点と対象セクションを明示し、部分出力をフルバックアップと表示しない。
- 他サービスの具体的な形式・UI・同期機能は採用しない。


## Foundation 44 — user-added media identity and playlist portability

**調査日:** 2026-12-07  
**焦点:** ユーザー追加メディアの由来/IDと、別アプリへ持ち出すplaylistの形式境界

| 参考資料 | 分野 | 確認した考え方 | EVE PLAYERへの示唆 | 採否 |
|---|---|---|---|---|
| [MusicBee Wiki — Library Preferences](https://musicbee.fandom.com/wiki/Library_Preferences) | Desktop music library | M3U/M3U8等のplaylist形式、相対ファイルパス、export先を選べる | portable playlistではtrack referenceとpath/metadataの前提を明示する必要がある | portability原則のみ参考。M3Uのローカルパス仕様はremote video IDに直接適用しない |
| [MusicBee Wiki — Playlists](https://musicbee.fandom.com/wiki/Playlists) | Playlist management | アプリ内playlistとexportした静的playlistは用途が異なる | アプリ内部の豊富なデータと外部向け簡易playlistは別スキーマにする | 概念を参考。MusicBee形式は不採用 |

### Foundation 44の判断
- 旧`tracks`は内蔵曲とユーザー追加曲の混在したライブラリsnapshotであり、custom-onlyリストとして扱わない。
- 旧版に明示的provenanceがないため、provider/IDと配布カタログを照合した候補分類は可能でも、完全な由来情報を復元できるとは限らない。
- M3Uのpath-oriented interchangeをそのまま導入せず、EVE PLAYER固有のremote provider IDを扱うportable formatが必要かは別途判断する。
- 今回の外部資料は参考のみ。MusicBeeの機能・形式は採用していない。


## Foundation 45 — identifier validation and provider boundaries

**調査日:** 2026-12-07  
**焦点:** provider-native identifiers, URL parsing, allowlist validation, and runtime availability.

| 参考資料 | 分野 | 確認した考え方 | EVE PLAYERへの示唆 | 採否 |
|---|---|---|---|---|
| [YouTube Data API — videos resource](https://developers.google.com/youtube/v3/docs/videos) | Video API | `id`はYouTubeが動画を一意に識別するresource ID | IDの意味は確認できるが、ページにない文字種/大小文字規則を推定しない | IDの意味づけのみ参考 |
| [OWASP Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html) | Application security | parse後にfieldごとの型/長さ/構造/配列上限を検証し、allowlistで拒否する | URL抽出後のID検証、Provider enum、record schema、上限を一元化する | 原則を参考採用 |
| [MDN — Input validation](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Input_validation) | Web platform | allowlist validationを基本とし、client-side validationだけに依存しない | 保存データ/移行データもtrust boundaryとして再検証する | 原則を参考採用 |

ニコニコIDのprefixについて第三者資料に複数の例があったが、公式の現行仕様として裏付けられていないため、許可形式の根拠には採用しない。旧v4.26の実装事実は`sm`/`so`に限定して記録する。

### Foundation 45の判断
- ProviderとIDを複合識別子候補として扱い、ID形状だけでProviderを推測しない。
- URL parse/ID抽出とProvider別形式検証を別ステップにし、抽出後に必ず再検証する。
- 構文上有効なIDと動画の存在/公開/埋め込み/再生可否を分離する。
- 外部資料は検証設計の原則としてのみ採用し、YouTube/NicoNicoの未確認仕様を補完しない。
