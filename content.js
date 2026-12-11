// 推し跳歌 content script：在 YouTube 影片旁邊顯示歌單，點一下跳歌。
(() => {
  "use strict";
  const TS_RE = /(?<![\d:])(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?![\d:])/;
  const state = {
    videoId: null, songs: [], highlights: [], sourceLabel: "", tab: "songs",
    filter: "", collapsed: false, fromList: false, commentBest: 0, token: 0
  };
  let panel, listEl, titleEl, tabsEl, searchEl, lastActive = -1, hovering = false;

  // ---------- 小工具 ----------
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const fmt = (s) => {
    s = Math.floor(s);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const mm = String(m).padStart(h ? 2 : 1, "0"), ss = String(sec).padStart(2, "0");
    return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  };
  const video = () => document.querySelector("video.html5-main-video") || document.querySelector("#movie_player video");
  const currentVideoId = () => {
    const u = new URL(location.href);
    if (u.pathname === "/watch") return u.searchParams.get("v");
    const m = u.pathname.match(/^\/live\/([\w-]{11})/);
    return m ? m[1] : null;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- 從文字解析時間軸 ----------
  function parseTimeline(text) {
    const out = [];
    for (const raw of text.split(/\r?\n/)) {
      const m = raw.match(TS_RE);
      if (!m) continue;
      const t = (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]);
      let name = raw.replace(new RegExp(TS_RE.source, "g"), " ")
        .replace(/^[\s\-–—~〜～|｜・•●▶►♪♫🎵🎶:：.,、()\[\]]+/u, "")
        .replace(/^\d{1,3}[.)、]\s*/, "")
        .replace(/[\s\-–—~〜～|｜]+$/u, "")
        .trim();
      out.push({ t, name: name || "（無標題）", artist: "" });
    }
    // 去掉重複、排序
    const seen = new Set();
    return out.filter((x) => !seen.has(x.t + "|" + x.name) && seen.add(x.t + "|" + x.name))
      .sort((a, b) => a.t - b.t);
  }

  function descriptionText() {
    const cands = document.querySelectorAll(
      "ytd-watch-metadata ytd-text-inline-expander, ytd-watch-metadata #description, #description-inline-expander"
    );
    let best = "";
    for (const c of cands) if ((c.textContent || "").length > best.length) best = c.textContent;
    return best;
  }

  // ---------- 面板 ----------
  function buildPanel() {
    panel = el("div", "oss-panel");
    const head = el("div", "oss-head");
    titleEl = el("div", "oss-title", "♪ 歌單");
    const btns = el("div", "oss-btns");
    const mk = (label, title, fn) => {
      const b = el("button", "oss-btn", label);
      b.title = title; b.addEventListener("click", fn); btns.append(b); return b;
    };
    mk("⏮", "上一首 (Alt+Shift+←)", () => step(-1));
    mk("⏭", "下一首 (Alt+Shift+→)", () => step(1));
    const col = mk("▾", "收起／展開", () => {
      state.collapsed = !state.collapsed;
      chrome.storage.local.set({ collapsed: state.collapsed });
      applyCollapsed(col);
    });
    head.append(titleEl, btns);
    tabsEl = el("div", "oss-tabs");
    searchEl = el("input", "oss-search");
    searchEl.placeholder = "搜尋歌名…";
    searchEl.addEventListener("input", () => { state.filter = searchEl.value.trim().toLowerCase(); renderList(); });
    // 防止在搜尋框打字時觸發 YouTube 快捷鍵
    searchEl.addEventListener("keydown", (e) => e.stopPropagation());
    listEl = el("div", "oss-list");
    listEl.addEventListener("mouseenter", () => (hovering = true));
    listEl.addEventListener("mouseleave", () => (hovering = false));
    panel.append(head, tabsEl, searchEl, listEl);
    (async () => {
      const s = await chrome.storage.local.get({ collapsed: false });
      state.collapsed = s.collapsed; applyCollapsed(col);
    })();
  }
  function applyCollapsed(btn) {
    panel.classList.toggle("oss-collapsed", state.collapsed);
    btn.textContent = state.collapsed ? "▸" : "▾";
  }

  async function mountPanel() {
    if (!panel) buildPanel();
    for (let i = 0; i < 40; i++) {
      const host = document.querySelector("ytd-watch-flexy #secondary-inner") || document.querySelector("ytd-watch-flexy #secondary");
      if (host && host.offsetParent !== null) {
        if (panel.parentElement !== host) host.prepend(panel);
        panel.classList.remove("oss-floating");
        return;
      }
      await sleep(250);
    }
    // 找不到右側欄（例如視窗很窄）就浮在畫面右下角
    document.body.append(panel);
    panel.classList.add("oss-floating");
  }

  const activeList = () => (state.tab === "songs" ? state.songs : state.highlights);

  function render() {
    if (!panel) return;
    const total = state.songs.length + state.highlights.length;
    panel.style.display = total ? "" : "none";
    const kind = !state.fromList ? "時間軸" : state.songs.length ? "歌單" : "精華";
    titleEl.textContent = `${state.songs.length && state.fromList ? "♪" : "⏱"} ${kind}` + (state.sourceLabel ? ` · ${state.sourceLabel}` : "");
    tabsEl.replaceChildren();
    const tabs = [["songs", state.fromList ? "歌曲" : "時間軸", state.songs.length], ["highlights", "精華", state.highlights.length]];
    if (!state.songs.length && state.highlights.length) state.tab = "highlights";
    for (const [key, label, n] of tabs) {
      if (!n) continue;
      const b = el("button", "oss-tab" + (state.tab === key ? " oss-on" : ""), `${label} ${n}`);
      b.addEventListener("click", () => { state.tab = key; render(); });
      tabsEl.append(b);
    }
    renderList();
  }

  function renderList() {
    listEl.replaceChildren();
    lastActive = -1;
    activeList().forEach((item, i) => {
      if (state.filter && !(item.name + " " + item.artist).toLowerCase().includes(state.filter)) return;
      const row = el("div", "oss-row");
      row.dataset.i = i;
      row.append(el("span", "oss-time", fmt(item.t)));
      const nm = el("span", "oss-name", item.name);
      if (item.artist) nm.append(el("span", "oss-artist", " / " + item.artist));
      row.append(nm);
      row.title = item.name;
      row.addEventListener("click", () => jump(item.t));
      listEl.append(row);
    });
    tick(true);
  }

  // ---------- 播放控制 ----------
  function jump(t) {
    const v = video();
    if (!v) return;
    v.currentTime = t;
    if (v.paused) v.play().catch(() => {});
  }
  function indexAt(list, now) {
    let idx = -1;
    for (let i = 0; i < list.length; i++) if (list[i].t <= now + 0.5) idx = i; else break;
    return idx;
  }
  function step(dir) {
    const v = video();
    const list = state.songs.length ? state.songs : state.highlights;
    if (!v || !list.length) return;
    const i = indexAt(list, v.currentTime);
    if (dir > 0) { if (i + 1 < list.length) jump(list[i + 1].t); }
    else if (i >= 0 && v.currentTime - list[i].t > 3) jump(list[i].t);
    else if (i > 0) jump(list[i - 1].t);
    else jump(list[0].t);
  }
  function tick(force) {
    const v = video();
    if (!v || !listEl) return;
    const i = indexAt(activeList(), v.currentTime);
    if (i === lastActive && !force) return;
    lastActive = i;
    for (const r of listEl.querySelectorAll(".oss-on")) r.classList.remove("oss-on");
    const row = listEl.querySelector(`.oss-row[data-i="${i}"]`);
    if (row) {
      row.classList.add("oss-on");
      if (!hovering) listEl.scrollTop = row.offsetTop - listEl.offsetTop - listEl.clientHeight / 3;
    }
  }
  setInterval(() => tick(false), 700);

  // ---------- 載入資料 ----------
  async function load() {
    const id = currentVideoId();
    if (id === state.videoId) return;
    const token = ++state.token;
    Object.assign(state, { videoId: id, songs: [], highlights: [], sourceLabel: "", fromList: false, commentBest: 0, filter: "", tab: "songs" });
    if (searchEl) searchEl.value = "";
    render();
    if (!id) return;
    await mountPanel();

    let res = null;
    try { res = await chrome.runtime.sendMessage({ type: "lookup", videoId: id }); } catch (e) {}
    if (token !== state.token) return;
    if (res?.entry && (res.entry.songs.length || res.entry.highlights.length)) {
      Object.assign(state, { songs: res.entry.songs, highlights: res.entry.highlights, sourceLabel: res.entry.source, fromList: true });
      render();
      return;
    }
    // 歌單網站沒有這支影片 → 讀說明欄
    for (let i = 0; i < 20 && token === state.token; i++) {
      const items = parseTimeline(descriptionText());
      if (items.length >= 2) {
        Object.assign(state, { songs: items, sourceLabel: "說明欄", commentBest: items.length });
        render();
        break;
      }
      await sleep(500);
    }
  }

  // 留言載入後，如果有時間軸比說明欄更完整，就改用留言的
  let scanTimer = null;
  const commentObserver = new MutationObserver(() => {
    if (state.fromList || !state.videoId || scanTimer) return;
    scanTimer = setTimeout(scanComments, 1500);
  });
  function scanComments() {
    scanTimer = null;
    if (state.fromList || !state.videoId) return;
    let best = null;
    for (const c of document.querySelectorAll("ytd-comment-thread-renderer #content-text")) {
      const items = parseTimeline(c.textContent || "");
      if (items.length >= 3 && items.length > state.commentBest && (!best || items.length > best.length)) best = items;
    }
    if (best) {
      Object.assign(state, { songs: best, sourceLabel: "留言", commentBest: best.length });
      render();
    }
  }

  function start() {
    commentObserver.observe(document.body, { childList: true, subtree: true });
    load();
  }
  document.addEventListener("yt-navigate-finish", () => load());
  window.addEventListener("popstate", () => setTimeout(load, 300));

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "command") step(msg.command === "next-song" ? 1 : -1);
  });

  start();
})();
