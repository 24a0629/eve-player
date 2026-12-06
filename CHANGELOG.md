# Changelog

## Foundation 7
- 再生履歴（最大100件）と再生開始時の履歴記録を追加
- 総再生開始回数・曲別再生回数・累計再生時間を保存
- NEXT UPキューを保存し、再起動後に復元。存在しない曲IDは除外
- シャッフルの再生済み管理を維持し、対象曲を一巡してから次サイクルへ
- 再生エラー時にNEXT UP／通常の次曲選択を使って自動スキップ（連続5回まで）
- 履歴・統計の表示を追加

## Foundation 6
- YouTube再生時間の表示とシークバーを追加（YouTubeのみ）
- 音量スライダーを追加
- シャッフルON/OFF、リピートOFF/ALL/ONEの操作UIを追加
- 再生状態表示を整理
- ニコニコ動画は未対応・実機検証待ちのまま明示

## Foundation 5以前
- YouTube IFrame Player API接続、再生画面、ライブラリ・NEXT UP連携
- Storage・Migration基盤
