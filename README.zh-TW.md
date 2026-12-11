# 推し跳歌 Oshi Song Skip YT

[English](README.md) | **繁體中文**

在 YouTube 影片右邊顯示歌單，點一下就跳到那首歌（粉絲非官方製作）。

## 安裝（Chrome / Edge）
1. 打開 `chrome://extensions`（Edge 是 `edge://extensions`）。
2. 打開右上角的「開發人員模式」。
3. 按「載入未封裝項目」，選這個 `oshi-song-skip-yt` 資料夾。
4. 打開任何一場 U00 的歌枠，右邊就會出現紫色的「歌單」面板。

## 功能
- 幽李鈴的影片：讀 [uririn-songlist](https://github.com/Kuan1125/uririn-songlist) 在 GitHub 上的 `data/songs.json` 和 `data/highlights.json`，分「歌曲」「精華」兩頁。
- 其他影片（Nene、小忍者…）：讀說明欄的時間軸；留言載入後，如果有更完整的時間軸留言，會自動改用留言的。
- 正在播的那首會亮起來，點一下就跳過去；可以搜尋歌名。
- ⏮ ⏭ 按鈕，或快捷鍵 Alt+Shift+← / Alt+Shift+→（可以在 `chrome://extensions/shortcuts` 改）。
- ▾ 收起面板，下次打開會記住。

## 設定
在 `chrome://extensions` 找到這個外掛 →「詳細資料」→「擴充功能選項」。
可以加更多歌單來源（例如之後的 Nene 版），每行一個：`名稱 | data 資料夾網址`。
資料每 6 小時更新一次，也可以按「立刻重新抓資料」。

## 注意
- 歌單網站 push 到 GitHub 之後，外掛才看得到新資料。
- 歌單只有開始時間，所以還不能自動跳過雜談。

## 授權
MIT，見 [LICENSE](LICENSE)。
