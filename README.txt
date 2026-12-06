EVE PLAYER v4.26

更新内容：AMBIENT MIXER（雨・波・焚き火・風の環境音をWeb Audioで生成、個別ON/OFF・音量調整、ミックスプリセット保存、JSONバックアップ対応）。

EVE PLAYER v4.25

【v4.25 SMART PLAYLIST EDITOR】
- 作成済みスマートプレイリストの名前・条件・AND/ORを編集できます。
- 編集フォームに現在の設定を読み込み、保存前に一致曲数をプレビューします。
- 編集キャンセルで既存ルールは変更されません。
- 既存のカスタムスマートプレイリストとバックアップ形式を維持します。

EVE PLAYER v4.20

【v4.20 新機能：SMART PLAYLIST BUILDER】
- 名前を付けたカスタムスマートプレイリストを作成できます。
- お気に入り・再生回数・プラットフォーム・カテゴリを条件に指定できます。
- 条件を最大2つ設定し、「すべて一致（AND）」「いずれか一致（OR）」を選べます。
- 作成したルールはブラウザ内に保存され、曲や再生統計の変化に応じて内容が自動更新されます。
- 作成したリストをシャッフル再生、削除できます。
- JSONバックアップ／復元にカスタムルールを含めます。

EVE PLAYER v4.17

【v4.17 新機能：DAILY PICKの選曲アルゴリズム強化】
- 再生回数が少ない曲・未再生曲を選びやすくします。
- 最終再生日から時間が経った曲を選びやすくします。
- お気に入り曲には小さな選出ボーナスを付けます。
- 完全な固定ランキングではなく、重み付きランダムで毎回の意外性を残します。
- 同じ日の選曲保持、手動での引き直し、前回曲の回避は維持します。
- おすすめ理由に再生履歴・お気に入り情報を反映します。

EVE PLAYER v4.16

【v4.16 新機能：DAILY PICK】
- ホーム画面に「今日の1曲」を表示します。
- 日付が変わると、その日の選曲に自動更新します。
- 同じ日の間は選曲を保持し、手動で引き直すこともできます。
- ライブラリ内の曲から選び、前回の候補とは異なる曲を優先します。
- おすすめ曲をそのまま再生できます。
- 選曲情報はブラウザのローカルストレージに保存し、JSONバックアップ・復元に対応します。
- 既存の再生履歴・ランダムサイクル・手動キューとは独立しています。

EVE PLAYER v4.15

【v4.15 新機能：再生統計】
- 実際にプレイヤーが再生中と判定したタイミングで再生回数を記録します。
- 曲ごとの累計再生時間を記録します。
- 総再生回数・累計再生時間・再生した曲数を表示します。
- 再生回数の多い曲を最大10曲ランキング表示します。
- 直近7日間の日別再生回数を簡易グラフで表示します。
- 統計データはブラウザのローカルストレージに保存し、JSONバックアップ・復元に対応します。
- 統計データのみをリセットできます。
- 一時停止からの再開は同じ再生セッションとして扱い、再生回数を重複加算しません。

【v4.15 フォルダ構成の整理】
- CSSを assets/css/app.css に分離しました。
- JavaScriptを assets/js/app.js に分離しました。
- 曲データは data/songs.json、PWA関連ファイルはルートおよび icons/ に整理しています。
- index.html は画面構造と各ファイルの読み込みを担当します。
- Service Workerのキャッシュ対象にCSS・JavaScriptを追加しました。

EVE PLAYER v4.15

【v4.14 新機能：プレイリストフォルダ】
- プレイリストをフォルダに分類できます。
- フォルダ内にサブフォルダを作成でき、階層構造で整理できます。
- フォルダを開いて、その場所にあるフォルダとプレイリストを表示します。
- フォルダ名の変更、フォルダの移動に対応。
- フォルダ削除時は、中のフォルダとプレイリストをひとつ上の階層へ移動し、内容を保持します。
- プレイリストを別フォルダまたはルートへ移動できます。
- フォルダ構造とプレイリストの所属情報をローカル保存します。
- JSONバックアップ・復元にフォルダ構造を含めます。旧バックアップにフォルダ情報がなくても読み込めます。
- 既存プレイリストは初回起動時にルート階層に表示されます。
- 曲データおよび既存の再生・キュー・メモ機能は変更しません。

EVE PLAYER v4.14

【v4.10 修正・改善：テーマ連動カラー／横スクロール対策】
- 右方向へのカードスワイプで、リスト下部に横スクロールバーが現れる問題を抑制。キュー関連リストの横方向のはみ出しをクリップし、縦スクロールは維持。
- プルダウンの枠・背景・選択中・ホバー・チェックマークをテーマカラーに連動。
- 縦スクロールバーのつまみ・レール・ホバー色をテーマカラーに連動。
- 既存の細く控えめな発光ライン＋カプセル形状を維持。
- 音量・再生位置スライダーの見た目や動作は変更しない。


【v4.9 改善：キュー操作・スクロールバー】
- MANUAL QUEUE / NEXT UP / SAVED QUEUES のカード操作を維持。
- スワイプ削除の判定距離をカード幅の約1/4に変更。判定距離を超えると赤く表示。
- ドラッグ中のカードは、つかんだ位置を保ったままポインターに追従。
- ドラッグ画像のつかみ位置もポインター位置に合わせて調整。
- 横スクロールバーを非表示にし、横方向のはみ出しを抑制。
- 縦スクロールバーを細い青〜シアンの発光ライン＋丸みのあるつまみに変更。通常時は控えめ、ホバー時のみ少し明るく表示。
- 音量・再生位置スライダーのデザインや動作は変更しない。


【v4.8.1 追加改善：ドラッグ中カード表示】
- MANUAL QUEUE / NEXT UP / SAVED QUEUES の並び替え時、移動中の曲を色付きの独立カードとしてポインターに追従表示
- 移動元カードは薄く残し、移動先の点灯表示（アクセント色）と、保持中カード（紫系）を視覚的に区別
- デスクトップのHTMLドラッグでもカスタムカードをドラッグ画像として表示


【v4.8 追加機能：保存キューの編集】
- 保存済みキューの名前をあとから変更できます。
- 現在の手動キューの内容で、保存済みキューを上書き更新できます。
- 空の手動キューでの上書きは防止します。
- 上書き前に確認を表示します。

【v4.6 追加機能】
- 手動キューを名前付きで複数保存できる「SAVED QUEUES」を追加。
- 保存したキューは、現在のキューを置き換える／末尾に追加する、を読み込み時に選択可能。
- 置き換え時は現在のキューがある場合に確認を表示。
- 読み込み時、ライブラリに存在しない曲は除外。
- 保存キューはブラウザのローカルストレージに保存。
- JSONバックアップ／復元に保存キューを含める。

【v4.6.1 修正】
- NEXT UPの複数曲表示（最大10曲）を復元。
- 手動キューを先頭に表示し、残り枠にランダム再生／ライブラリ順の予定曲を表示。
- ランダムサイクルの全曲分の順序管理は維持し、画面表示だけを最大10曲に制限。

【主な機能】
- YouTube / ニコニコ動画の再生、ランダム再生（同一サイクル内で重複なし）
- ライブラリ、プレイリスト、お気に入り、再生履歴、手動再生キュー
- キューの保存・読み込み・名前変更・内容更新・削除
- 音量・再生速度・リピート・自動次曲・スリープタイマー
- ミニプレイヤー、拡大Now Playing、キーボード操作、PWA
- JSONバックアップの書き出し・読み込み

【重要な制限】
- 保存キューは現在の手動キューの曲順を保存します。ランダム再生サイクル全体の内部状態を保存する機能ではありません。
- 保存キューはブラウザのローカルストレージに保存されます。同じブラウザ内で利用でき、JSONバックアップで移行できます。
- YouTube / ニコニコ動画の埋め込みプレイヤーを使うため、ブラウザやOSがバックグラウンド再生を止める場合があります。
- オフラインキャッシュはアプリ画面と楽曲データが対象です。動画・音声そのものはキャッシュしません。

【公開】
ZIP内の EVE_PLAYER_v4.20 フォルダの中身（index.html / assets / data / icons / manifest.webmanifest / sw.js など）をGitHubリポジトリのルートに配置し、Vercelからデプロイしてください。PWA・Service WorkerはHTTPS環境（またはlocalhost）で動作します。

【v4.8 追加機能：キューのカード操作】
・MANUAL QUEUEとNEXT UPのカードをドラッグして順番変更できます。
・カードを横方向に幅の約1/3以上スワイプして離すと、その項目を削除／次回再生対象から除外します。
・削除判定の距離を超えるとカードが赤く表示されます。
・保存キュー一覧もカードのドラッグで順番変更でき、横スワイプで削除できます。
・並び替え操作用の上下ボタン、手動キューの削除ボタンを廃止しました。


EVE PLAYER v4.11
- Added per-track personal notes on the Song Detail screen. Notes can be saved, edited, and deleted.
- Notes are stored locally in the browser and included in JSON backup/restore.
- Existing backups without notes remain compatible.


EVE PLAYER v4.13
- Playlist management: manual drag reorder, pinning, and sort by name/created/updated.
- Playlist order, pin state, and sort mode are included in JSON backup/restore.
- Existing playlists remain compatible; missing metadata is initialized on load.


Version 4.18
- Added RADIO MODE / SMART PLAYLISTS with mood-based and current-track-seeded selection.
- Manual queue remains higher priority than radio-generated tracks.
- Radio cycle avoids repeats until eligible tracks have been played.
- Radio mode state is included in JSON backup/restore.


SMART PLAYLISTS (v4.19)
- Recently Added: ライブラリ末尾の20曲を表示
- Most Played: 再生回数上位30曲（再生記録がある曲のみ）
- Rarely Played: 再生回数下位30曲
- Favorites: お気に入り曲
- Not Recently Played: 最終再生日時が古い曲・未再生曲
各リストは開くたびに現在のライブラリ・再生統計・お気に入りから自動生成されます。


v4.25: Custom smart playlist organization: manual drag sorting, name/creation sorting, pinning, and duplication. Organization metadata is included in the existing smartRules JSON backup.


v4.25: Expanded player now includes a YouTube playback timeline with elapsed/total time and seeking. NicoNico timeline is informational/disabled because reliable seek control is not available through this embed integration.


v4.25: THEATER MODE - player video expands to a centered cinematic view; exit with the on-screen button or Escape. Playback remains in the existing embedded player.
