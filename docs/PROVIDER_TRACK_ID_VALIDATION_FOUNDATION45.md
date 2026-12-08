# Foundation 45 — Provider別Track ID識別・検証監査

**調査日:** 2026-12-07  
**段階:** Phase 0（静的調査・設計判断のみ）  
**対象:** v4.26実ソースfixture、v5.00 Provider/Playback/UI、legacy migration

## 1. 結論

現状は、曲IDをProviderへ振り分ける規則がアプリ内で統一されていない。旧版の追加処理はURL抽出後の検証が一部不十分で、登録時に通った値が再生時に拒否される可能性がある。v5.00にもYouTube IDの判定規則が複数あり、NicoNicoの初期化は実機検証待ちである。

Phase 0では修正せず、後続のデータモデル/Provider設計Phaseで共通の正規化・検証境界を決める。

## 2. ソースで確認した実装

### v4.26

- `extractYouTubeId()`は生IDに`^[\\w-]{11}$`を使う。これはJavaScriptのASCII `\\w`とハイフンを許容する。
- `youtu.be`のURLでは最初のpath segmentを返すだけで、返却値に11文字チェックを再適用していない。
- `youtube.com/watch`では`v` query値をそのまま返す。URLからの抽出後に共通ID検証を行っていない。
- `embed/shorts/live`は11文字パターンを部分一致で抽出し、末尾境界を要求しない。
- NicoNicoの生IDは`sm`または`so`に数字が続く形式。`nico.ms`/`nicovideo.jp`の`/watch/`から同じ接頭辞を抽出する。
- `getPlatform()`は明示`platform`があればその値をそのまま返し、なければ`sm`/`so`形式以外をYouTube扱いにする。
- 重複判定は`platform`を比較したうえでIDを小文字化して比較する。ProviderごとのID大小文字規則を考慮した実装ではない。
- `addTrack()`は抽出結果を保存するが、抽出したIDと明示platformの整合性やタイトル・配列サイズなどの構造検証は見当たらない。

### v5.00

- `YouTubeProvider.loadTrack()`は`^[\\w-]{11}$`を検査する。
- `PlaybackManager.#providerFor()`も同じ`[\\w-]{11}`でYouTubeかどうかを推測し、それ以外をNicoNicoへ振り分ける。recordの明示`provider`/`platform`を参照しない。
- `app.js`のサムネイル表示と曲詳細UIは`^[A-Za-z0-9_-]{11}$`でYouTubeと判定する。Provider/Playbackの`\\w`判定と同じ共通関数ではない。
- NicoNico Providerの`initialize()`は実機検証待ちとして明示的にエラーを返す。NicoNico IDの形式が妥当でも、現状v5.00で再生できることを意味しない。
- migrationのtrack検査は現在、object・non-empty string ID・重複IDを中心に確認する。ProviderとIDの整合性、タイトルの型/長さ、曲配列の上限、未知フィールド、URLのcanonical formは検査しない。

## 3. 設計上のリスク

| 論点 | 現状の問題 | 将来の扱い候補 |
|---|---|---|
| Provider判定 | ID形状からYouTube/NicoNicoを推測。明示providerと矛盾する値を排除しない | `provider`を必須のenumにし、ID検証をprovider別に行う |
| YouTube ID | URL抽出後の共通検証がない経路がある。`\\w`判定と厳密ASCII判定が混在 | URLを許可host/pathごとにparseし、抽出IDへ同一validatorを必ず適用 |
| NicoNico ID | 旧版の対応形式は`sm`/`so`に限定。外部資料で見つかる他prefixを旧版対応済みと誤認しない | 現行Provider仕様を確認して許可形式を決める。未対応prefixはunknownとして保持/隔離 |
| 重複 | v4.26は全providerでIDを小文字化。v5 migrationはID単体の重複検査 | 複合キー`provider + provider-native ID`。IDのcase policyはProvider別仕様で決定 |
| URL/IDの同一性 | URL表記・生ID・canonical URLの扱いが未定義 | canonical URLはIDから生成できる場合のみ導出し、元URLと誤称しない |
| 再生可否 | 形式上のID、実在する動画、公開状態、埋め込み許可、地域/年齢制限、Provider動作が混同されやすい | `syntactically-valid`と`runtime-availability`を別状態にする。可用性は実行時に変化する |
| メタデータ | 旧追加曲は汎用タイトル等の最小形。由来・追加日時がない | 不明値は不明のまま保持し、推定で補わない |
| migration | raw保存とruntime登録が別。未知provider/壊れたrecordの扱いが未定義 | 原本archiveを保持し、受入・拒否・隔離・重複・未解決を個別reportする |

## 4. 将来の検証契約（提案・未採用）

1. 入力は最初にURLか生IDかを区別し、許可host・scheme・path/queryを明示的にparseする。
2. 抽出後のIDは必ずProvider固有validatorへ通す。抽出成功を検証成功とみなさない。
3. `provider`は`youtube`/`niconico`等の許可値に限定し、ID形状からproviderを暗黙決定しない。
4. 重複キーはproviderとIDの組。IDの大小文字を変換するかはProviderの識別子仕様が裏付ける場合に限る。
5. titleは表示用Unicode文字列として長さ上限を定義し、空/空白のみ/制御文字等の扱いを決める。HTMLとして解釈しない。
6. 曲配列に件数・総サイズ上限を設け、各recordの必須/任意/未知field方針を定義する。
7. 検証結果は「形式不正」「Provider不明」「重複」「未対応ID形式」「metadata不正」「runtime未確認」等に分類する。
8. 有効なIDでも動画の存在・公開・埋め込み許可・再生成功は保証しない。再生エラーをID形式不正へ誤分類しない。
9. migrationで拒否したrecordも原本archiveから消さず、復旧/再試行できるようにする。

## 5. 推奨する将来データの識別子

`{ provider, id }`を曲の識別キー候補とする。`title`、`category`、`origin`、`sourceUrl`、`addedAt`は識別子に混ぜない。`sourceUrl`は入力URLが実際に保存されている場合のみ原文として保持し、ない場合に生成したURLを「元URL」と呼ばない。`origin`と`addedAt`が旧データにない場合は`unknown`/null相当で保持する。

## 6. 参照資料と採否

- [YouTube Data API — videos resource](https://developers.google.com/youtube/v3/docs/videos): `id`はYouTubeが動画を一意に識別するIDとして説明される。API上のresource IDであり、文字列形式や大小文字の正規化規則をこのページだけから推定しない。
- [OWASP Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html): fieldごとに型・長さ・許容文字/構造・配列上限を定義し、parse後に検証し、許可リストで拒否理由を明確にする考え方を参考にする。
- [MDN — Input validation](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Input_validation): allowlist validationを基本とし、クライアント側検証のみを安全境界としない考え方を参考にする。
- ニコニコIDについては、検索で見つかった第三者資料に複数prefixの例があるが、公式仕様として確認できていないため、許可ID形式の根拠には採用しない。v4.26の静的実装が扱う`sm`/`so`のみを旧版実装の事実として記録する。

**採否:** 入力検証の設計原則のみ参考採用。ProviderのID形式・大小文字・NicoNico対応範囲の確定、runtime実装、migration変換は後続Phaseへ保留。

## 7. このFoundationの範囲

製品コード、Provider、Catalog、migration runtime、再生/UI/保存データ形式は変更していない。監査文書・静的テスト・README/CHANGELOG/Phase 0記録・build metadataのみ更新。実ブラウザ、YouTube/NicoNico実再生、動画可用性、ユーザーデータ移行は未検証。Phase 0は継続。
