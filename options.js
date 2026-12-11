const DEFAULT_SOURCES = [
  { name: "幽李鈴 Uririn", base: "https://raw.githubusercontent.com/Kuan1125/uririn-songlist/main/data/" }
];
const $ = (id) => document.getElementById(id);
const msg = (t) => ($("msg").textContent = t);

(async () => {
  const { sources } = await chrome.storage.sync.get({ sources: DEFAULT_SOURCES });
  $("src").value = sources.map((s) => `${s.name} | ${s.base}`).join("\n");
})();

$("save").addEventListener("click", async () => {
  const sources = [];
  for (const line of $("src").value.split("\n")) {
    if (!line.trim()) continue;
    const [name, base] = line.includes("|") ? line.split("|").map((x) => x.trim()) : ["", line.trim()];
    if (!/^https:\/\//.test(base)) { msg("這行的網址要用 https:// 開頭：" + line); return; }
    sources.push({ name: name || base, base });
  }
  await chrome.storage.sync.set({ sources });
  msg("已儲存，正在重新抓資料…");
  refresh();
});

async function refresh() {
  let r;
  try { r = await chrome.runtime.sendMessage({ type: "refresh" }); } catch (e) { return msg("失敗：" + e); }
  if (r.error) return msg("失敗：" + r.error);
  msg(`完成：共 ${r.count} 支影片有歌單。` + (r.errors?.length ? "\n有問題的來源：\n" + r.errors.join("\n") : ""));
}
$("refresh").addEventListener("click", () => { msg("抓資料中…"); refresh(); });
