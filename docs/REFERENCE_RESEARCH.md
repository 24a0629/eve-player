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
