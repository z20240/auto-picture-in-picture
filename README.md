# Auto Picture in Picture

切換分頁時，**自動**把正在播放的影片變成懸浮播放器（子母畫面 / Picture-in-Picture），切回原分頁時自動關閉。複製 Arc browser 的體驗，但不需要手動點任何按鈕。

## 運作原理

`video.requestPictureInPicture()` 規定必須由使用者手勢觸發，「切換分頁」不算手勢——這是市售外掛都要手動點按鈕的原因。本外掛改用 Chrome 內建的 **Media Session auto-PiP**：對正在播放的影片註冊 `enterpictureinpicture` handler，**由 Chrome 自己**在切走分頁時呼叫它，藉此合法地自動進入 PiP。切回分頁時 Chrome 原生自動退出 PiP。

> 已知行為：Chrome 的 auto-PiP 需要「使用者先與頁面互動過（sticky activation）」。實務上你按過播放就滿足；偶爾第一次切走不觸發、第二次才中，屬正常。

## 觸發條件

影片需**同時**滿足才會自動 PiP（用來濾掉廣告、背景小影片）：

- 正在播放（非暫停、非結束、緩衝足夠）
- 有聲音（非靜音、音量 > 0）
- 尺寸夠大（寬高皆 ≥ 200px，或面積佔視窗 ≥ 25%）

頁面上有多個符合條件的影片時，選**面積最大**者。

## 安裝（載入未封裝項目）

1. 開 `chrome://extensions`
2. 右上角開啟 **開發者模式 / Developer mode**
3. 點 **載入未封裝項目 / Load unpacked**，選**本資料夾**（含 `manifest.json` 的這層）
4. 完成。打開任一影片站播放，切走分頁即會自動懸浮。

## 控制（點 extension icon）

- **全局啟用**：總開關
- **在本站停用 / 啟用**：把當前網域加入 / 移出黑名單
- **管理黑名單…**：開啟設定頁，列出所有已封鎖網域並可逐一移除（也可在 `chrome://extensions` 該外掛的「擴充功能選項」進入）

設定即時生效，不需重整分頁。儲存在 `chrome.storage.sync`，跨裝置同步。

## 開發

- 純 JS、零建置步驟、零依賴。
- 純邏輯在 `src/logic.js`，測試：

```bash
node --test
```

- 產生上架 zip：

```bash
./scripts/package.sh   # 輸出 dist/auto-floating-player-vX.Y.Z.zip
```

上架文案見 `docs/store-listing.md`，隱私政策見 `PRIVACY.md`。

- 結構：
  - `src/background.js` — service worker，設定的唯一真實來源
  - `src/bridge.js` — isolated world，讀設定、把「本站是否啟用」傳給主世界
  - `src/logic.js` + `src/content.js` — 主世界（MAIN），偵測影片、註冊 auto-PiP handler
  - `src/popup.*` — 開關 UI
  - `_locales/` — 多語系字串（en / ja / zh_TW / zh_CN）；UI 依瀏覽器語言自動切換，退回 en
  - `spike/` — 最初驗證可行性的最小範例，保留作參考

## 手動驗收清單

| # | 操作 | 預期 |
|---|---|---|
| 1 | YouTube / Bilibili / 任一影音站播放影片，切走分頁 | 自動彈出懸浮播放器 |
| 2 | 切回原分頁 | 懸浮播放器自動關閉 |
| 3 | 播放靜音影片 / 頁面廣告小影片，切走分頁 | 不觸發 |
| 4 | popup 關閉「全局啟用」，切走分頁 | 不觸發 |
| 5 | 某站按「在本站停用」，切走分頁 | 該站不觸發；其他站仍正常 |
| 6 | 變更設定後不重整分頁 | 即時生效 |
