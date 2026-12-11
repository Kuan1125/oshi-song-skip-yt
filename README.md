# Oshi Song Skip YT（推し跳歌）

**English** | [繁體中文](README.zh-TW.md)

An unofficial, fan-made Chrome extension that shows a song list next to YouTube karaoke streams. Click a song to jump straight to it.

## Install (Chrome / Edge)
1. Open `chrome://extensions` (`edge://extensions` on Edge).
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this `oshi-song-skip-yt` folder.
4. Open any 幽李鈴 Uririn karaoke stream. A purple song list panel appears on the right.

## Features
- Uririn's videos: reads `data/songs.json` and `data/highlights.json` from [uririn-songlist](https://github.com/Kuan1125/uririn-songlist) on GitHub, split into **Songs** and **Highlights** tabs.
- Other videos (Nene, Iroha, …): reads timestamps from the video description. Once comments load, it switches to a timestamp comment if that one is more complete.
- The current song is highlighted; click any row to jump. Search by song name.
- ⏮ ⏭ buttons, or shortcuts Alt+Shift+← / Alt+Shift+→ (change them at `chrome://extensions/shortcuts`).
- ▾ collapses the panel; the choice is remembered.

## Settings
In `chrome://extensions`, open this extension's **Details** → **Extension options**.
Add more songlist sources (for example a future Nene version), one per line: `name | URL of the data/ folder`.
Data refreshes every 6 hours, or press **Refresh now**.

## Notes
- New songs show up after the songlist site is pushed to GitHub.
- The song list only has start times, so automatic "skip the talking" isn't supported yet.

## License
MIT, see [LICENSE](LICENSE).
