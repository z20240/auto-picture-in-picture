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
Your video should never stop just because you switched tabs.

Auto Picture in Picture keeps your video playing in a floating mini window the moment you leave the tab — and closes it the moment you come back. No buttons. No shortcuts. No pop-up you have to hunt for. You just switch tabs, and your video floats along with you.

THE MAGIC: ZERO CLICKS
Every other Picture-in-Picture extension makes you do the work — click the icon, press a shortcut, right-click twice. This one doesn't ask anything of you. Start a video, switch tabs, and it's already floating. Switch back, and it's gone. It feels less like an extension and more like the way your browser should have worked all along.

Reply to an email while the tutorial keeps playing. Skim a second article without losing your podcast's video. Keep the game on screen while you look something up. Your video simply follows you.

SMART BY DEFAULT
It only floats videos you actually care about — ones that are playing, have sound, and are big enough to matter. Ads, muted autoplay loops, and tiny background clips are ignored, so the mini window never pops up when you don't want it.

FULLY IN YOUR CONTROL
- One toggle to turn it on or off everywhere.
- One click to disable it on any site you don't want it on.
- A simple blocklist page to review and undo those choices anytime.

PRIVATE BY DESIGN
Auto Picture in Picture collects nothing. It has no analytics, no tracking, and no servers. Your only settings — the on/off switch and your blocklist — stay in your own Chrome account. Nothing ever leaves your browser.

Install it once, forget it's there, and enjoy video that never gets left behind.

(Tip: the very first time you switch away from a page, Chrome may need you to have interacted with it first — a one-time browser rule. After that, it's completely automatic.)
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
