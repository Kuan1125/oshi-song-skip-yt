// 推し跳歌 background: 讀歌單網站的資料，整理成「影片 ID → 歌曲／精華」的索引。
const DEFAULT_SOURCES = [
  { name: "幽李鈴 Uririn", base: "https://raw.githubusercontent.com/Kuan1125/uririn-songlist/main/data/" }
];
const CACHE_HOURS = 6;

async function getSettings() {
  const s = await chrome.storage.sync.get({ sources: DEFAULT_SOURCES });
  return s;
}

async function fetchJson(url) {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(url + " → HTTP " + r.status);
  return r.json();
}

async function buildIndex(sources) {
  const index = {};
  const errors = [];
  const slot = (id, src) => (index[id] ||= { source: src, songs: [], highlights: [] });
  for (const src of sources) {
    const base = src.base.endsWith("/") ? src.base : src.base + "/";
    try {
      const songs = await fetchJson(base + "songs.json");
      for (const [lang, list] of Object.entries(songs.songs || {})) {
        for (const s of list) {
          if (!s.streamId || typeof s.timeSeconds !== "number") continue;
          slot(s.streamId, src.name).songs.push({ t: s.timeSeconds, name: s.name, artist: s.artist || "", lang });
        }
      }
    } catch (e) { errors.push(String(e)); }
    try {
      const hl = await fetchJson(base + "highlights.json");
      for (const h of hl.highlights || []) {
        if (!h.streamId || typeof h.timeSeconds !== "number") continue;
        slot(h.streamId, src.name).highlights.push({ t: h.timeSeconds, name: h.text });
      }
    } catch (e) { /* 沒有精華檔也沒關係 */ }
  }
  for (const v of Object.values(index)) {
    v.songs.sort((a, b) => a.t - b.t);
    v.highlights.sort((a, b) => a.t - b.t);
  }
  return { index, errors };
}

async function getIndex(force = false) {
  const { cache } = await chrome.storage.local.get("cache");
  if (!force && cache && Date.now() - cache.at < CACHE_HOURS * 3600e3) return cache;
  const { sources } = await getSettings();
  const { index, errors } = await buildIndex(sources);
  const fresh = { at: Date.now(), index, errors };
  // 全部失敗時保留舊快取
  if (Object.keys(index).length === 0 && cache) return cache;
  await chrome.storage.local.set({ cache: fresh });
  return fresh;
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.type !== "lookup" && msg.type !== "refresh") return;
  (async () => {
    try {
      if (msg.type === "lookup") {
        const c = await getIndex();
        reply({ entry: c.index[msg.videoId] || null });
      } else {
        const c = await getIndex(true);
        reply({ count: Object.keys(c.index).length, errors: c.errors, at: c.at });
      }
    } catch (e) { reply({ entry: null, error: String(e) }); }
  })();
  return true;
});

chrome.commands.onCommand.addListener(async (command) => {
  // 沒有 tabs 權限時讀不到 tab.url，所以直接送訊息；不是 YouTube 分頁就不會有人接收。
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  try { await chrome.tabs.sendMessage(tab.id, { type: "command", command }); } catch { /* 不是 YouTube 分頁 */ }
});
