# v4.26 機能・画面・操作インベントリ

**対象:** `EVE_PLAYER_v4.26.zip`（README、HTML、JavaScript、CSS、songs.json）  
**比較先:** `EVE_PLAYER_v5.00_foundation31.zip`  
**調査:** Foundation 32 / 2026-12-07  
**状態:** 静的ソース調査。ブラウザでの実動作を保証するものではない。

## 1. 静的調査で確認した規模

| 対象 | 確認結果 | 注記 |
|---|---:|---|
| 配布ファイル | 10 | README、HTML、CSS、JS、songs、PWA関連、アイコン |
| `app.js` | 2005 lines | 関数・イベント・状態管理の中心 |
| 名前付き `function` 宣言 | 147 | 正規表現による静的抽出。無名関数やコールバックは含まない |
| HTML画面 | 11 | home/player/library/favorites/playlists/detail/statistics/history/smart playlists/settings |
| HTML `id` | 199 | 重複なし。画面内147、共通UI41 |
| `addEventListener` 呼び出し文字列 | 149 | 動的に生成されるイベントもあり、実際のイベント数と同義ではない |
| CSSルールブロック | 565 | 単純なブロック抽出。ネスト構文の意味解析ではない |
| Local Storageキー | 19 | ソースから抽出し、個別に記録 |
| バックアップの `data` 項目 | 17 | `exportBackup` の実装から抽出 |

## 2. 機能領域インベントリと担当Phase案

「存在する」はv4.26ソースに実装があるという意味。「v5.00の現状」はFoundation 31の静的コード・画面・テストを確認した範囲であり、実ブラウザ動作の合格を意味しない。

| 機能領域 | v4.26で確認した内容 | Foundation 31の静的状況 | 担当Phase案 |
|---|---|---|---|
| 曲カタログ | 内蔵曲、ユーザー追加曲、YouTube/NicoNico ID判定 | 内蔵279曲はバイト単位で一致。ユーザー追加曲の完全移行は未確認 | Phase 1/2 |
| YouTube再生 | IFrame API、再生・一時停止・停止・曲送り、状態・エラー処理 | Provider実装あり。ブラウザ・動画ごとの実再生は未確認 | Phase 2、受入はPhase 6 |
| NicoNico再生 | iframe/postMessage経由の操作 | Providerは明示的に未対応エラーを返す。互換実装ではない | Phase 2、受入はPhase 6 |
| 再生制御 | 前曲、次曲、自動次曲、repeat、shuffle cycle、音量、速度、fade | PlaybackManagerに基礎実装。すべての旧操作との同等性は未確認 | Phase 2 |
| 再生タイムライン | 時間表示、シーク | YouTube用の基礎あり。各Providerでの対応は未確認 | Phase 2/3 |
| キュー | NEXT UP、並べ替え、削除、全消去、スワイプ/ドラッグ | QueueStore/PlaybackManagerあり。旧キューの意味的移行は未完 | Phase 2/3 |
| 保存キュー | 作成、読込、名前変更、更新、削除 | v5 SavedQueueStoreあり。v4.26データからの変換は未完 | Phase 1/2 |
| お気に入り | 追加/解除、ランダム再生、一覧 | v5 CollectionStoreに基本操作・連携あり。実画面動作は未確認 | Phase 2/3 |
| プレイリスト | CRUD、曲追加/削除、順序変更、直接/ランダム再生 | CRUD、複製、比較、移動、変換などのstore実装あり。UI全操作を個別検証要 | Phase 2/3 |
| フォルダ | フォルダ作成、階層、移動、一覧 | Foundation 31の現行画面・storeで機能同等性を確認できず | Phase 3/4で必要性判断 |
| 曲詳細・編集・メモ | 詳細画面、曲情報編集、個別メモ | Foundation 31で同等UI/データ変換を確認できず | Phase 3/4で必要性判断 |
| 履歴・統計 | 再生履歴、再生回数、累計時間、日別統計、ランキング/チャート | v5側に新履歴・統計ストアあり。旧履歴・旧統計の意味的移行は未確認 | Phase 2/4 |
| Daily Pick | 日替わり曲、再抽選 | Foundation 31で同等機能を確認できず | Phase 4で必要性判断 |
| Radio Mode | ムード/seed/候補/再生済み状態 | Foundation 31で同等機能を確認できず | Phase 4で必要性判断 |
| Smart Playlists | 標準ルール、カスタム条件、編集、プレビュー、順序 | Foundation 31で同等機能を確認できず | Phase 4で必要性判断 |
| Ambient Mixer | rain/ocean/fire/wind、音量、プリセット、Web Audio | Foundation 31で同等機能を確認できず | Phase 4で必要性判断 |
| Sleep Timer / Fade | 時間指定/曲終わり停止、フェード遷移 | Foundation 31で同等UI・動作を確認できず | Phase 2/4で必要性判断 |
| ミニ/拡大プレイヤー | ミニプレイヤー、Now Playing拡大、Media Session | Foundation 31で同等UIを確認できず | Phase 3 |
| Theater Mode | プレイヤー表示切替 | Foundation 31で同等UIを確認できず | Phase 3/5で必要性判断 |
| 外観・テーマ | プリセット/自由色、CSSテーマ | v5に別テーマ・レイアウト基盤あり。旧テーマ値の意味変換は未確定 | Phase 3/5 |
| 設定・バックアップ | 設定保存、JSON全体出力/検証/復元 | v5移行基盤・一部設定変換あり。v4全体バックアップ互換は未完 | Phase 1/2、受入はPhase 6 |
| PWA/Service Worker | manifest、アイコン、キャッシュ | v5にもPWA基盤あり。公開・更新・オフラインの実機検証は未完 | Phase 1/6 |

## 3. 画面一覧

| 画面ID | ID数 | 主な役割 |
|---|---:|---|
| `home-screen` | 16 | ホーム、Daily Pick、Radio Mode |
| `player-screen` | 37 | 再生、設定、NEXT UP、保存キュー、スリープ、フェード |
| `smart-playlists-screen` | 16 | Smart Playlistとカスタム条件ビルダー |
| `settings-screen` | 24 | テーマ、Ambient Mixer、バックアップ、前回再生復元 |
| `library-screen` | 7 | 曲追加、検索、フィルター、一覧 |
| `favorites-screen` | 3 | お気に入り一覧・再生 |
| `playlists-screen` | 11 | プレイリスト、フォルダ、ソート |
| `playlist-detail-screen` | 9 | 説明、曲一覧、追加、再生 |
| `song-detail-screen` | 17 | 曲詳細、メモ、曲情報編集 |
| `statistics-screen` | 6 | 再生回数、時間、上位曲、週次チャート |
| `history-screen` | 1 | 再生履歴 |

## 4. 画面内IDの全一覧

### `home-screen`（16 IDs）

`start-button`、`home-track-count`、`daily-pick-title`、`daily-pick-date`、`daily-pick-song-title`、`daily-pick-song-meta`、`daily-pick-reason`、`daily-pick-play`、`daily-pick-refresh`、`radio-mode-title`、`radio-mode-status`、`radio-mood`、`radio-seed`、`radio-start`、`radio-stop`、`radio-description`

### `player-screen`（37 IDs）

`now-title`、`now-category`、`theater-toggle`、`back-button`、`play-status`、`player-platform-label`、`youtube-player`、`niconico-player`、`prev-button`、`play-pause-button`、`next-button`、`playback-settings-details`、`auto-next-toggle`、`repeat-mode`、`fade-transition-toggle`、`fade-duration`、`shuffle-toggle`、`volume-value`、`volume-control`、`speed-mode`、`sleep-timer-duration`、`sleep-timer-start`、`sleep-timer-end-track`、`sleep-timer-cancel`、`sleep-timer-status`、`next-up-label`、`next-up-content`、`player-message`、`error-actions`、`error-retry`、`error-next`、`queue-count`、`queue-list`、`queue-clear`、`saved-queue-count`、`save-current-queue`、`saved-queue-list`

### `smart-playlists-screen`（16 IDs）

`smart-playlist-grid`、`smart-builder-heading`、`smart-builder-form`、`smart-rule-name`、`smart-rule-logic`、`smart-rule-field-1`、`smart-rule-op-1`、`smart-rule-value-1`、`smart-rule-field-2`、`smart-rule-op-2`、`smart-rule-value-2`、`smart-builder-preview`、`smart-rule-submit`、`smart-rule-cancel`、`smart-playlist-sort`、`custom-smart-playlists`

### `settings-screen`（24 IDs）

`color-picker`、`ambient-master-toggle`、`ambient-rain-toggle`、`ambient-rain-volume`、`ambient-rain-value`、`ambient-ocean-toggle`、`ambient-ocean-volume`、`ambient-ocean-value`、`ambient-fire-toggle`、`ambient-fire-volume`、`ambient-fire-value`、`ambient-wind-toggle`、`ambient-wind-volume`、`ambient-wind-value`、`ambient-preset-select`、`ambient-preset-save`、`ambient-preset-delete`、`ambient-status`、`backup-export`、`backup-import-trigger`、`backup-import-file`、`last-playback-restore`、`last-playback-label`、`restore-last-track`

### `library-screen`（7 IDs）

`song-count`、`add-form`、`video-input`、`song-search`、`search-clear`、`search-summary`、`song-list`

### `favorites-screen`（3 IDs）

`favorite-count`、`play-favorites-button`、`favorite-list`

### `playlists-screen`（11 IDs）

`playlist-count`、`playlist-create-form`、`playlist-name-input`、`folder-create-form`、`folder-name-input`、`folder-root-button`、`folder-breadcrumb`、`folder-grid`、`playlist-sort-select`、`playlist-sort-hint`、`playlist-grid`

### `playlist-detail-screen`（9 IDs）

`playlist-detail-back`、`playlist-detail-title`、`playlist-detail-count`、`playlist-play-random`、`playlist-add-from-library`、`playlist-description-input`、`playlist-description-count`、`playlist-description-save`、`playlist-detail-list`

### `song-detail-screen`（17 IDs）

`song-detail-back`、`detail-song-title`、`detail-song-meta`、`track-note-heading`、`track-note-input`、`track-note-count`、`track-note-delete`、`track-note-save`、`detail-play-button`、`detail-queue-button`、`detail-playlist-button`、`detail-favorite-button`、`detail-edit-button`、`song-edit-form`、`edit-song-title`、`edit-song-category`、`edit-song-cancel`

### `statistics-screen`（6 IDs）

`stats-play-count`、`stats-listening-time`、`stats-track-count`、`stats-top-tracks`、`stats-week-chart`、`stats-reset`

### `history-screen`（1 IDs）

`history-list`

### 画面外の共通UI（41 IDs）

`brand-home`、`menu-open`、`menu-backdrop`、`menu-close`、`confirm-backdrop`、`confirm-title`、`confirm-message`、`confirm-cancel`、`confirm-delete`、`song-actions-backdrop`、`song-actions-title`、`song-actions-description`、`action-add-queue`、`action-playlist-select`、`action-add-playlist`、`action-cancel`、`mini-player`、`mini-open-player`、`mini-title`、`mini-sub`、`mini-prev`、`mini-next`、`mini-play-pause`、`mini-expand`、`theater-exit`、`expanded-player`、`expanded-close`、`expanded-art-image`、`expanded-art-mark`、`expanded-title`、`expanded-sub`、`expanded-favorite`、`playback-timeline`、`timeline-current`、`timeline-duration`、`timeline-seek`、`timeline-note`、`expanded-prev`、`expanded-play-pause`、`expanded-next`、`toast`


## 5. JavaScript関数インベントリ

以下はv4.26の`app.js`から抽出した名前付き`function`宣言147件。機能群への分類は調査用であり、内部依存関係や呼び出し順を表すものではない。

### データ保存・統計・Daily Pick

`safeRead`、`save`、`statsTrack`、`saveListeningStats`、`startStatsSession`、`stopStatsSession`、`formatListeningTime`、`localDateKey`、`chooseDailyPick`、`renderDailyPick`、`renderStatistics`

### 画面遷移・プレイヤー表示・OS連携

`showToast`、`getPreviousTrack`、`playPreviousTrack`、`formatPlaybackTime`、`updatePlaybackTimeline`、`startPlaybackTimeline`、`openExpandedPlayer`、`closeExpandedPlayer`、`updateMediaSession`、`setupMediaSession`、`updateMiniPlayer`、`showScreen`、`closeMenu`、`openMenu`、`navigateMenu`、`setTheme`、`setTheaterMode`

### 楽曲カタログ・検索・お気に入り・削除

`getPlatform`、`extractYouTubeId`、`extractNiconicoId`、`renderSongs`、`setPlatformFilter`、`toggleFavorite`、`closeOpenedSwipe`、`attachSwipeToDelete`、`requestSongDelete`、`closeConfirm`、`confirmSongDelete`、`addTrack`

### Smart Playlist

`getSmartPlaylistItems`、`playSmartPlaylist`、`evaluateSmartCondition`、`getCustomSmartItems`、`saveCustomSmartRules`、`playCustomSmartPlaylist`、`saveSmartSortMode`、`getOrderedCustomSmartRules`、`moveSmartRule`、`renderCustomSmartPlaylists`、`setSmartConditionForm`、`beginEditSmartRule`、`resetSmartRuleForm`、`readSmartRuleForm`、`validateSmartRule`、`updateSmartRulePreview`、`createCustomSmartPlaylist`、`renderSmartPlaylists`

### プレイリスト・フォルダ・曲詳細・メモ

`savePlaylists`、`renderPlaylists`、`getFolderPath`、`moveFolder`、`renderPlaylistDetail`、`openSongActions`、`closeSongActions`、`addSelectedSongToPlaylist`、`openSongDetail`、`getTrackNotes`、`getTrackNoteKey`、`updateTrackNoteCount`、`saveTrackNote`、`deleteTrackNote`、`getDetailSong`、`saveSongEdits`、`playPlaylistRandom`

### 履歴・キュー・Radio Mode

`renderFavorites`、`playRandomFavorites`、`renderHistory`、`addHistory`、`updateTitleFromPlayer`、`saveQueue`、`saveSavedQueues`、`renderSavedQueues`、`saveCurrentQueue`、`loadSavedQueue`、`deleteSavedQueue`、`renameSavedQueue`、`updateSavedQueue`、`addToQueue`、`getNextUpTracks`、`radioScore`、`radioCandidates`、`startRadio`、`chooseRadioTrack`、`stopRadio`、`renderRadio`、`renderNextUp`、`appendNextUpRow`、`reorderNextUp`、`removeNextUpTrack`、`attachCardGestures`、`renderQueue`、`removeQueueItem`、`moveQueueItem`

### タイマー・Ambient Mixer

`stopForSleepTimer`、`clearSleepTimer`、`updateSleepTimerStatus`、`startSleepTimer`、`setSleepTimerForTrackEnd`、`saveAmbientState`、`ambientNoiseBuffer`、`createAmbientSound`、`ensureAmbientAudio`、`updateAmbientAudio`、`renderAmbientSettings`、`applyAmbientPreset`、`setupAmbientMixer`

### 再生エンジン・Provider・再生設定

`savePlaybackSettings`、`applyPlaybackSettings`、`stopFadeAnimation`、`animatePlayerVolume`、`startFadeMonitor`、`handleTrackEnded`、`playNextTrack`、`shuffleArray`、`ensureRandomCycle`、`fillShufflePreview`、`setShuffle`、`applyVolumeAndSpeed`、`chooseRandomTrack`、`playRandom`、`clearPlaybackError`、`explainYouTubeError`、`showPlaybackError`、`playTrack`、`sendNicoCommand`、`loadYouTubeAPI`、`onYouTubeAPIReady`、`togglePlayback`

### カスタムUI・バックアップ・初期化

`syncEveSelect`、`closeEveSelects`、`enhanceEveSelect`、`exportBackup`、`validateBackup`、`importBackup`、`setupLastPlaybackRestore`、`initialize`


## 6. v5.00側で別途確認が必要なこと

- Foundation 31のUIはv4.26の11画面をそのまま持つ構造ではなく、プレイヤー/ライブラリ/コレクション/履歴/設定/移行を中心とする構成。
- NicoNico Providerは現状、初期化時に未対応エラーを返す。Foundation 31 READMEにある「基礎実装」を、再生可能と解釈してはいけない。
- v4.26の19キーを旧スナップショットに保持することと、v5.00の各機能でそのデータを使用できることは別問題。
- UI、キーボード、スワイプ、ドラッグ、Media Session、PWA、YouTube/NicoNicoの実動作は、ソース静的調査だけでは合格判定できない。
- この表はv4.26の機能を全て復活させる約束ではない。採否は必要性・利用価値・保守コスト・技術的制約を担当Phaseで判断する。

## 7. Phase 0で決めること／担当Phaseで実行すること

Phase 0では、各項目の現状・利用価値・データ依存・リスク・担当Phaseを決める。削除・改変・統合・再設計・実装は、原則として担当Phaseで行う。Phase 0の調査中に既存コードを都合よく変更して監査結果を見えなくしない。
