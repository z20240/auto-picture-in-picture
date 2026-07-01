# Chrome Web Store 上架文案（複製貼上用）

上架後台的每個欄位對應如下。英文欄位直接貼英文版；審查用英文較順。

---

## Product name（名稱，≤ 45 字元）

```
Auto Picture in Picture
```

## Summary / Short description（摘要，≤ 132 字元）

```
Automatically pops a playing video into a floating Picture-in-Picture window when you switch tabs, and closes it when you switch back.
```

## Detailed description（詳細說明）

```
Auto Picture in Picture brings the "automatic mini player" experience to any Chrome tab.

When you switch away from a tab that is playing a video, the video automatically continues in a floating Picture-in-Picture window. When you switch back, the floating window closes automatically. No clicking, no shortcuts — it just works.

HOW IT WORKS
It uses Chrome's built-in Media Session auto Picture-in-Picture mechanism, so the floating player is triggered by the browser itself when you leave the tab. (Note: the first time you switch away, Chrome may require you to have interacted with the page first; this is normal browser behavior.)

WHEN IT TRIGGERS
To avoid ads and background clips, the floating player only activates for a video that is:
- currently playing,
- not muted (has audible sound), and
- large enough on screen.
If several videos qualify, the largest one is chosen.

CONTROLS
Click the extension icon to:
- Toggle the feature globally on/off.
- Disable it on the current site.
Open "Manage blocklist" to see every disabled site and remove them individually.

PRIVACY
This extension collects nothing. Your settings are stored locally in Chrome and synced only through your own Chrome account. No data is sent anywhere.
```

## Category（分類）

建議選 **Productivity**（或 Tools）。

## Language（語言）

外掛本身已內建多語系（`_locales/`：英/日/繁中/簡中），**UI 會自動依使用者的瀏覽器語言切換**，找不到時退回英文。
商店後台的「主要語言」建議設 **English**；名稱與描述會依 `_locales` 各語系的 `appName` / `appDesc` 自動在地化顯示。

---

## Single purpose（單一用途說明，必填）

```
This extension has a single purpose: to automatically move a currently-playing video into a floating Picture-in-Picture window when the user switches away from the tab, and to close it when the user returns.
```

## Permission justifications（權限用途說明，逐條必填）

**activeTab**

```
Used only when the user opens the extension popup, to read the current tab's hostname so the popup can offer a "disable on this site" toggle. No tab data is stored or transmitted.
```

**storage**

```
Stores the user's own settings — the global on/off toggle and the list of disabled sites — using chrome.storage.sync. No browsing data is collected.
```

**Host access — content scripts on all sites (`<all_urls>`)**

```
The extension must run on any website the user watches videos on, because a video can appear on any domain. The content script detects a qualifying playing video and registers Chrome's Media Session auto Picture-in-Picture handler. It does not read page content, cookies, or personal data, and sends nothing off the page.
```

**Remote code**

```
No. The extension contains no remotely hosted code; all logic ships in the package.
```

## Data usage disclosures（資料用途，後台勾選）

- Does your extension collect user data? → **No**
- 所有「是否蒐集 X」的項目一律勾 **不蒐集 / No**。
- 需要一個隱私政策網址 → 見 PRIVACY.md（發佈到任一網址即可，例如 GitHub）。
