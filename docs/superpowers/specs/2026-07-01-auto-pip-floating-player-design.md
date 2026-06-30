# Auto-PiP Floating Player — 設計文件

**日期：** 2026-07-01
**狀態：** 設計核可中（spike 已驗證可行）

## 目標

寫一個 Chrome Extension（Manifest V3），讓使用者**切換到其他分頁時，正在播放的影片自動進入懸浮播放器（Picture-in-Picture）**，切回原分頁時自動關閉——複製 Arc browser 的殺手級體驗，但不需要使用者手動點按鈕。

## 背景與關鍵技術決策

`video.requestPictureInPicture()` 規定必須由使用者手勢觸發，而「切換分頁」（`visibilitychange`）不算手勢。這是市售外掛都要手動點按鈕的原因，也是 Arc 能自動、一般外掛不能的根本差異。

**解法（已 spike 驗證）：** 利用 Chrome 內建的 **Media Session auto-PiP** 機制。由 content script 對播放中的影片註冊 `navigator.mediaSession.setActionHandler('enterpictureinpicture', …)`，**由 Chrome 自己**在切走分頁時呼叫此 handler，handler 內再呼叫 `requestPictureInPicture()`——此路徑被瀏覽器視為合法，不卡手勢限制。

**Spike 結論（2026-07-01，YouTube 實測）：**
- ✅ Chrome 確實在切走分頁時呼叫 handler，成功進入 PiP
- ✅ 切回分頁時原生自動退出 PiP（**不需我們處理**）
- ✅ 注入頁面主世界（`world: "MAIN"`）是必要條件，handler 須在頁面自身 JS context 才被觸發
- ⚠️ 已知行為：auto-PiP 需「sticky activation」（使用者先與頁面互動過），偶爾第一次切走不觸發、之後才觸發。視為正常，不特別處理。

## 範圍

- **目標網站：** 所有網站（content script 注入 `<all_urls>`）
- **切回行為：** 自動關閉懸浮播放器（Chrome 原生支援）
- **觸發門檻：** 影片需同時滿足「正在播放 + 有聲音 + 尺寸夠大」
- **控制：** 全局開關 + 單站黑名單

## 架構（Manifest V3）

```
floatingPlayerPlugin4Chrome/
├── manifest.json          # MV3；content_scripts 注入 <all_urls> world:MAIN；storage 權限
├── src/
│   ├── content.js         # 核心：偵測影片、判斷觸發條件、註冊/撤銷 auto-PiP handler
│   ├── background.js      # service worker：維護全局開關 + 黑名單，回應 content 查詢
│   └── popup.html / popup.js  # icon UI：全局開關 Toggle +「本站停用」按鈕
├── icons/                 # 16/48/128
└── spike/                 # 已驗證的最小範例，保留作參考
```

### 注意：MAIN world 與 chrome.storage 的限制

`world: "MAIN"` 的 content script **無法直接使用 `chrome.storage` / `chrome.runtime`**（那些 API 只存在於 isolated world）。因此設定的讀取需跨 world 溝通。採用**雙 content script**：

- **isolated world script**（預設 world）：能用 `chrome.storage`，負責讀取全局開關 + 黑名單，透過 `window.postMessage` 把「本站是否啟用」傳給 main world script。
- **main world script**：負責 DOM 偵測與註冊 media session handler（必須在 main world）。

兩者以 `window.postMessage`（帶固定 namespace 字串避免衝突）通訊。

## 元件職責

### content（main world）— `content.js`
**做什麼：** 偵測頁面上正在播放的影片，對符合條件者註冊 auto-PiP handler；收到「本站停用」訊息時撤銷 handler。
**怎麼用：** 由 manifest 自動注入所有頁面 main world。
**依賴：** 從 isolated world script 經 `postMessage` 取得啟用狀態。

觸發條件判斷（三者皆需成立）：
1. **正在播放：** `!video.paused && !video.ended && video.readyState > 2`
2. **有聲音：** `!video.muted && video.volume > 0`（盡量再判斷有音軌；無法判斷時以前兩者為準）
3. **夠大：** 影片渲染面積佔視窗比例 ≥ 門檻（初版：寬高皆 ≥ 200px 或面積佔視窗 ≥ 25%，取較寬鬆者）

以 `playing` 事件（capture phase）+ 週期掃描處理 SPA 換頁與延遲載入的播放器。若多個影片符合，選**面積最大**者作為 PiP 目標。

### content（isolated world）— `content-bridge.js`
**做什麼：** 啟動時向 background 查詢「全局開關 + 當前網域是否在黑名單」，把結果 `postMessage` 給 main world；監聽 background 的狀態變更廣播，即時轉發。
**怎麼用：** manifest 注入所有頁面預設 world。
**依賴：** `chrome.runtime` 與 background 通訊。

### background（service worker）— `background.js`
**做什麼：** 單一狀態來源。維護 `chrome.storage.sync` 中的 `{ enabled: boolean, blocklist: string[] }`；回應 content 查詢；popup 變更設定後廣播給所有分頁。
**怎麼用：** 由 runtime message 驅動。
**依賴：** `chrome.storage.sync`、`chrome.tabs`（廣播）。

### popup — `popup.html` / `popup.js`
**做什麼：** 顯示全局開關 Toggle 與當前網域的「停用/啟用本站」按鈕；寫入 `chrome.storage.sync` 並通知 background 廣播。
**怎麼用：** 點 extension icon 開啟。
**依賴：** `chrome.storage.sync`、`chrome.tabs`（取得當前分頁網域）、`chrome.runtime`。

## 資料流

```
popup ──設定變更──► chrome.storage.sync ──► background 廣播
                                                    │
                                          chrome.tabs.sendMessage
                                                    ▼
                                    content-bridge (isolated world)
                                                    │ window.postMessage
                                                    ▼
                                       content (main world)
                                   ├─ 啟用：掃描影片 → 註冊 handler
                                   └─ 停用：撤銷 handler
                                                    │
                          （切走分頁）Chrome 呼叫 handler → requestPictureInPicture()
```

## 狀態模型（chrome.storage.sync）

```js
{
  enabled: true,            // 全局開關，預設開
  blocklist: ["example.com"]  // 停用的網域（host，不含協定/路徑）
}
```

黑名單比對以當前頁面 `location.hostname` 為準（含子網域精確比對，初版不做萬用字元）。

## 錯誤處理

- 瀏覽器不支援 PiP / Media Session API → 靜默停用，不干擾頁面。
- `requestPictureInPicture()` 拋錯（如 `NotAllowedError`）→ catch 後靜默略過。
- main world 與 isolated world 通訊逾時（拿不到狀態）→ **預設為啟用**（fail-open，符合「裝了就能用」的期待）。
- 影片移除 / 換頁 → 重新掃描，更新 handler 目標。

## 測試策略

由於核心依賴瀏覽器 auto-PiP 行為，**自動化單元測試只涵蓋純邏輯**，整合行為靠手動驗證：

**可單元測試的純函式**（抽成不依賴 DOM/chrome API 的模組）：
- 觸發條件判斷 `shouldAutoPip(videoState, viewport)`
- 黑名單比對 `isBlocked(hostname, blocklist)`
- 選最大影片 `pickPrimaryVideo(videos)`

**手動驗證清單（沿用 spike 流程）：**
1. YouTube / Bilibili / 任一第三方影音站，切走分頁 → 自動 PiP
2. 切回 → 自動關閉
3. 靜音影片 / 廣告小影片 → 不觸發
4. popup 全局關閉 → 不觸發
5. 某站加入黑名單 → 該站不觸發、其他站正常
6. 設定變更即時生效（不需重整分頁）

## 非目標（YAGNI）

- 不做萬用字元 / regex 黑名單（初版精確 host 比對）
- 不自製懸浮窗 UI（用瀏覽器原生 PiP）
- 不做 Document PiP API 的自訂控制項
- 不做跨裝置以外的雲端同步（`storage.sync` 已夠）
- 不處理 DRM / 加密影片的特例
```
