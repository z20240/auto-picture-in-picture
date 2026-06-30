# Auto-PiP Floating Player Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Chrome MV3 extension that auto-enters Picture-in-Picture when the user switches away from a tab playing a qualifying video, and auto-exits on return.

**Architecture:** Media Session `enterpictureinpicture` handler registered in the page MAIN world (validated by spike). A second isolated-world bridge script reads `chrome.storage` settings and relays enable-state to the main world via `window.postMessage`. Background service worker is the single source of truth for the global toggle + per-host blocklist.

**Tech Stack:** Plain JS, no build step, no dependencies. Unit tests via Node built-in `node:test`.

## Global Constraints

- Manifest V3.
- No external dependencies, no build step.
- `world: "MAIN"` content script CANNOT use `chrome.*` APIs — settings must arrive via `postMessage` from the isolated-world bridge.
- Settings stored in `chrome.storage.sync` as `{ enabled: boolean, blocklist: string[] }`. Default `enabled: true`.
- Fail-open: if main world never receives settings, treat as enabled.
- `postMessage` payloads carry a fixed namespace tag `"__AUTO_PIP__"` to avoid collisions.
- Pure logic lives in `src/logic.js`, dual-exposed: `globalThis.AutoPipLogic` (for content) and `module.exports` (for tests).

---

### Task 1: Pure logic module (`src/logic.js`)

**Files:**
- Create: `src/logic.js`
- Test: `test/logic.test.js`

**Interfaces:**
- Produces:
  - `shouldAutoPip(v, viewport) -> boolean` where `v = { paused, ended, readyState, muted, volume, width, height }`, `viewport = { w, h }`
  - `isBlocked(hostname, blocklist) -> boolean`
  - `pickPrimaryVideo(videos) -> video | null` where each video has `{ width, height }`; returns largest by area

- [ ] **Step 1: Write failing tests** `test/logic.test.js`

```js
const test = require("node:test");
const assert = require("node:assert");
const { shouldAutoPip, isBlocked, pickPrimaryVideo } = require("../src/logic.js");

const VP = { w: 1280, h: 720 };
const ok = { paused: false, ended: false, readyState: 4, muted: false, volume: 1, width: 800, height: 450 };

test("shouldAutoPip: qualifying video", () => {
  assert.equal(shouldAutoPip(ok, VP), true);
});
test("shouldAutoPip: paused -> false", () => {
  assert.equal(shouldAutoPip({ ...ok, paused: true }, VP), false);
});
test("shouldAutoPip: ended -> false", () => {
  assert.equal(shouldAutoPip({ ...ok, ended: true }, VP), false);
});
test("shouldAutoPip: not enough readyState -> false", () => {
  assert.equal(shouldAutoPip({ ...ok, readyState: 1 }, VP), false);
});
test("shouldAutoPip: muted -> false", () => {
  assert.equal(shouldAutoPip({ ...ok, muted: true }, VP), false);
});
test("shouldAutoPip: zero volume -> false", () => {
  assert.equal(shouldAutoPip({ ...ok, volume: 0 }, VP), false);
});
test("shouldAutoPip: tiny video -> false", () => {
  assert.equal(shouldAutoPip({ ...ok, width: 120, height: 80 }, VP), false);
});
test("shouldAutoPip: large-by-percent passes even if a dimension < 200", () => {
  // 350x180 -> area 63000; 25% of 1280x720 (230400) = 57600 -> passes by percent
  assert.equal(shouldAutoPip({ ...ok, width: 350, height: 180 }, VP), true);
});
test("isBlocked: exact host", () => {
  assert.equal(isBlocked("example.com", ["example.com"]), true);
});
test("isBlocked: not listed", () => {
  assert.equal(isBlocked("youtube.com", ["example.com"]), false);
});
test("isBlocked: empty list", () => {
  assert.equal(isBlocked("youtube.com", []), false);
});
test("pickPrimaryVideo: largest by area", () => {
  const a = { width: 100, height: 100 };
  const b = { width: 800, height: 450 };
  assert.equal(pickPrimaryVideo([a, b]), b);
});
test("pickPrimaryVideo: empty -> null", () => {
  assert.equal(pickPrimaryVideo([]), null);
});
```

- [ ] **Step 2: Run, verify fail** — `node --test` → FAIL (module not found / undefined).

- [ ] **Step 3: Implement** `src/logic.js`

```js
(function (global) {
  var MIN_DIM = 200;          // both dimensions >= this, OR
  var MIN_AREA_RATIO = 0.25;  // area >= this fraction of viewport

  function isLargeEnough(v, viewport) {
    if (v.width >= MIN_DIM && v.height >= MIN_DIM) return true;
    var area = v.width * v.height;
    var vp = (viewport.w || 0) * (viewport.h || 0);
    return vp > 0 && area / vp >= MIN_AREA_RATIO;
  }

  function shouldAutoPip(v, viewport) {
    if (!v) return false;
    var playing = !v.paused && !v.ended && v.readyState > 2;
    var audible = !v.muted && v.volume > 0;
    return playing && audible && isLargeEnough(v, viewport);
  }

  function isBlocked(hostname, blocklist) {
    if (!hostname || !blocklist) return false;
    return blocklist.indexOf(hostname) !== -1;
  }

  function pickPrimaryVideo(videos) {
    if (!videos || !videos.length) return null;
    return videos.reduce(function (best, v) {
      if (!best) return v;
      return v.width * v.height > best.width * best.height ? v : best;
    }, null);
  }

  var api = { shouldAutoPip: shouldAutoPip, isBlocked: isBlocked, pickPrimaryVideo: pickPrimaryVideo };
  global.AutoPipLogic = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
```

- [ ] **Step 4: Run, verify pass** — `node --test` → all PASS.
- [ ] **Step 5: Commit** — `feat: pure logic for auto-pip trigger conditions`

---

### Task 2: Background service worker (`src/background.js`)

**Files:**
- Create: `src/background.js`

**Interfaces:**
- Message protocol (runtime):
  - `{ type: "GET_SETTINGS" }` -> responds `{ enabled, blocklist }`
  - `{ type: "SETTINGS_CHANGED" }` (from popup) -> background re-broadcasts to all tabs
- Broadcast to tabs: `{ type: "SETTINGS_UPDATE", enabled, blocklist }`

- [ ] **Step 1: Implement** `src/background.js`

```js
const DEFAULTS = { enabled: true, blocklist: [] };

async function getSettings() {
  const s = await chrome.storage.sync.get(DEFAULTS);
  return { enabled: s.enabled !== false, blocklist: Array.isArray(s.blocklist) ? s.blocklist : [] };
}

async function broadcast() {
  const settings = await getSettings();
  const tabs = await chrome.tabs.query({});
  for (const t of tabs) {
    if (t.id == null) continue;
    chrome.tabs.sendMessage(t.id, { type: "SETTINGS_UPDATE", ...settings }).catch(() => {});
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "GET_SETTINGS") {
    getSettings().then(sendResponse);
    return true; // async response
  }
  if (msg && msg.type === "SETTINGS_CHANGED") {
    broadcast();
  }
});

chrome.runtime.onInstalled.addListener(async () => {
  const cur = await chrome.storage.sync.get(DEFAULTS);
  await chrome.storage.sync.set({
    enabled: cur.enabled !== false,
    blocklist: Array.isArray(cur.blocklist) ? cur.blocklist : [],
  });
});
```

- [ ] **Step 2: Commit** — `feat: background service worker as settings source of truth`

---

### Task 3: Isolated-world bridge (`src/bridge.js`)

**Files:**
- Create: `src/bridge.js`

**Interfaces:**
- Consumes: background `GET_SETTINGS` / `SETTINGS_UPDATE`.
- Produces: `window.postMessage({ __tag: "__AUTO_PIP__", enabled: boolean })` to main world. `enabled` is the EFFECTIVE state for THIS host (global enabled AND not blocked).

- [ ] **Step 1: Implement** `src/bridge.js`

```js
(function () {
  var TAG = "__AUTO_PIP__";
  var host = location.hostname;

  function effective(settings) {
    var blocked = (settings.blocklist || []).indexOf(host) !== -1;
    return settings.enabled !== false && !blocked;
  }

  function push(settings) {
    window.postMessage({ __tag: TAG, enabled: effective(settings) }, "*");
  }

  // initial fetch
  chrome.runtime.sendMessage({ type: "GET_SETTINGS" }, function (settings) {
    if (chrome.runtime.lastError || !settings) {
      window.postMessage({ __tag: TAG, enabled: true }, "*"); // fail-open
      return;
    }
    push(settings);
  });

  // live updates
  chrome.runtime.onMessage.addListener(function (msg) {
    if (msg && msg.type === "SETTINGS_UPDATE") push(msg);
  });
})();
```

- [ ] **Step 2: Commit** — `feat: isolated-world bridge relays effective enable-state to main world`

---

### Task 4: Main-world content script (`src/content.js`)

**Files:**
- Create: `src/content.js`

**Interfaces:**
- Consumes: `globalThis.AutoPipLogic` (Task 1); `window.postMessage` `{ __tag:"__AUTO_PIP__", enabled }` (Task 3).
- Behavior: when enabled, register `enterpictureinpicture` handler on the qualifying primary video; when disabled, clear the handler.

- [ ] **Step 1: Implement** `src/content.js`

```js
(function () {
  var TAG = "__AUTO_PIP__";
  var L = globalThis.AutoPipLogic;
  var enabled = true;            // fail-open default
  var registeredVideo = null;

  if (!("pictureInPictureEnabled" in document) || !("mediaSession" in navigator) || !L) return;

  function videoState(v) {
    return {
      paused: v.paused, ended: v.ended, readyState: v.readyState,
      muted: v.muted, volume: v.volume,
      width: v.clientWidth || v.videoWidth, height: v.clientHeight || v.videoHeight,
    };
  }

  function clearHandler() {
    try { navigator.mediaSession.setActionHandler("enterpictureinpicture", null); } catch (e) {}
    registeredVideo = null;
  }

  function register(video) {
    if (video === registeredVideo) return;
    registeredVideo = video;
    try {
      navigator.mediaSession.setActionHandler("enterpictureinpicture", async function () {
        try { await video.requestPictureInPicture(); } catch (e) {}
      });
    } catch (e) {}
  }

  function scan() {
    if (!enabled) { clearHandler(); return; }
    var vp = { w: window.innerWidth, h: window.innerHeight };
    var candidates = [].slice.call(document.querySelectorAll("video")).filter(function (v) {
      return L.shouldAutoPip(videoState(v), vp);
    });
    var primary = L.pickPrimaryVideo(candidates.map(function (v) {
      return { width: v.clientWidth || v.videoWidth, height: v.clientHeight || v.videoHeight, _el: v };
    }));
    if (primary) register(primary._el); else clearHandler();
  }

  window.addEventListener("message", function (e) {
    if (e.source !== window || !e.data || e.data.__tag !== TAG) return;
    enabled = e.data.enabled !== false;
    scan();
  });

  document.addEventListener("playing", function (e) {
    if (e.target instanceof HTMLVideoElement) scan();
  }, true);

  scan();
  setInterval(scan, 2000);
})();
```

- [ ] **Step 2: Commit** — `feat: main-world content script registers auto-pip on qualifying video`

---

### Task 5: Manifest + popup + icons (`manifest.json`, `src/popup.*`, `icons/`)

**Files:**
- Create: `manifest.json`, `src/popup.html`, `src/popup.js`, `icons/icon16.png`, `icons/icon48.png`, `icons/icon128.png`

**Interfaces:**
- manifest registers: background service worker; isolated bridge (default world); `logic.js`+`content.js` (MAIN world, in that order); popup; storage permission.
- popup reads/writes `chrome.storage.sync`, sends `{ type: "SETTINGS_CHANGED" }`.

- [ ] **Step 1: Create** `manifest.json`

```json
{
  "manifest_version": 3,
  "name": "Auto Floating Player",
  "version": "1.0.0",
  "description": "切換分頁時自動以懸浮播放器（子母畫面）繼續播放正在播放的影片。",
  "permissions": ["storage", "tabs"],
  "background": { "service_worker": "src/background.js" },
  "action": { "default_popup": "src/popup.html", "default_title": "Auto Floating Player" },
  "icons": { "16": "icons/icon16.png", "48": "icons/icon48.png", "128": "icons/icon128.png" },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["src/bridge.js"],
      "run_at": "document_idle",
      "all_frames": true,
      "world": "ISOLATED"
    },
    {
      "matches": ["<all_urls>"],
      "js": ["src/logic.js", "src/content.js"],
      "run_at": "document_idle",
      "all_frames": true,
      "world": "MAIN"
    }
  ]
}
```

- [ ] **Step 2: Create** `src/popup.html`

```html
<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8" />
<style>
  body { font: 13px/1.5 -apple-system, sans-serif; width: 240px; margin: 0; padding: 14px; }
  h1 { font-size: 14px; margin: 0 0 12px; }
  .row { display: flex; align-items: center; justify-content: space-between; margin: 10px 0; }
  button { width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 6px; background: #fff; cursor: pointer; }
  button:hover { background: #f5f5f5; }
  .host { color: #888; font-size: 12px; word-break: break-all; }
  input { transform: scale(1.3); }
</style>
</head>
<body>
  <h1>Auto Floating Player</h1>
  <div class="row"><span>全局啟用</span><input type="checkbox" id="enabled" /></div>
  <div class="host" id="host"></div>
  <div class="row"><button id="siteToggle"></button></div>
  <script src="popup.js"></script>
</body>
</html>
```

- [ ] **Step 3: Create** `src/popup.js`

```js
const DEFAULTS = { enabled: true, blocklist: [] };

async function getCurrentHost() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try { return new URL(tab.url).hostname; } catch (e) { return null; }
}

async function load() {
  const s = await chrome.storage.sync.get(DEFAULTS);
  const enabled = s.enabled !== false;
  const blocklist = Array.isArray(s.blocklist) ? s.blocklist : [];
  const host = await getCurrentHost();

  document.getElementById("enabled").checked = enabled;
  document.getElementById("host").textContent = host || "(此頁面不適用)";

  const btn = document.getElementById("siteToggle");
  const blocked = host && blocklist.indexOf(host) !== -1;
  btn.textContent = !host ? "—" : blocked ? "在本站啟用" : "在本站停用";
  btn.disabled = !host;

  document.getElementById("enabled").onchange = async (e) => {
    await chrome.storage.sync.set({ enabled: e.target.checked });
    chrome.runtime.sendMessage({ type: "SETTINGS_CHANGED" });
  };

  btn.onclick = async () => {
    const next = blocked ? blocklist.filter((h) => h !== host) : blocklist.concat([host]);
    await chrome.storage.sync.set({ blocklist: next });
    chrome.runtime.sendMessage({ type: "SETTINGS_CHANGED" });
    load();
  };
}

load();
```

- [ ] **Step 4: Generate placeholder icons** (solid-color PNGs at 16/48/128) and verify sizes.
- [ ] **Step 5: Commit** — `feat: manifest, popup UI, and icons`

---

### Task 6: README + manual verification

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write README** with install steps (Load unpacked) and the manual verification checklist from the spec.
- [ ] **Step 2: Run full manual checklist** in Chrome; record results.
- [ ] **Step 3: Commit** — `docs: readme and manual verification results`
```
