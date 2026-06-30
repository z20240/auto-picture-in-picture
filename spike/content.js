// ============================================================
//  Auto-PiP Spike — 驗證「切走分頁時 Chrome 是否自動彈出懸浮播放器」
//  只做最小驗證，所有事件都 console.log，方便在 DevTools 觀察。
//  注入於 MAIN world（見 manifest），讓 media session handler
//  註冊在頁面自己的 JS context，最大化 auto-PiP 被觸發的機率。
// ============================================================
(() => {
  const TAG = "%c[Auto-PiP Spike]";
  const STYLE = "color:#fff;background:#e4007f;padding:2px 6px;border-radius:3px";
  const log = (...a) => console.log(TAG, STYLE, ...a);

  log("已注入，等待影片播放…", location.href);

  if (!("pictureInPictureEnabled" in document)) {
    log("⚠️ 此瀏覽器不支援 Picture-in-Picture API，spike 無法驗證。");
    return;
  }
  if (!("mediaSession" in navigator)) {
    log("⚠️ 此瀏覽器不支援 Media Session API。");
    return;
  }

  let registeredVideo = null;

  // 把指定影片登記為 auto-PiP 的目標
  function registerAutoPip(video) {
    if (video === registeredVideo) return;
    registeredVideo = video;

    log("偵測到播放中的影片，註冊 auto-PiP handler →", {
      width: video.videoWidth,
      height: video.videoHeight,
      muted: video.muted,
      volume: video.volume,
    });

    try {
      navigator.mediaSession.setActionHandler("enterpictureinpicture", async () => {
        log("🎯 Chrome 呼叫了 enterpictureinpicture handler！正在嘗試進入 PiP…");
        try {
          await video.requestPictureInPicture();
          log("✅ 成功進入懸浮播放器。");
        } catch (e) {
          log("❌ requestPictureInPicture 失敗：", e.name, e.message);
        }
      });
      log("handler 已註冊。現在切換到別的分頁試試看。");
    } catch (e) {
      log("❌ 無法註冊 enterpictureinpicture handler：", e.name, e.message);
    }

    video.addEventListener("enterpictureinpicture", () =>
      log("▶️ 影片已進入 PiP（enterpictureinpicture 事件）")
    );
    video.addEventListener("leavepictureinpicture", () =>
      log("⏹️ 影片已離開 PiP（leavepictureinpicture 事件）")
    );
  }

  // 找出目前正在播放的影片並登記
  function scan() {
    const videos = [...document.querySelectorAll("video")];
    const playing = videos.find(
      (v) => !v.paused && !v.ended && v.readyState > 2
    );
    if (playing) registerAutoPip(playing);
  }

  // 監聽所有現存 / 之後出現的影片的 playing 事件
  document.addEventListener("playing", (e) => {
    if (e.target instanceof HTMLVideoElement) registerAutoPip(e.target);
  }, true);

  // 觀察 visibility 變化，純粹記錄時間點方便對照
  document.addEventListener("visibilitychange", () =>
    log("visibilitychange →", document.visibilityState)
  );

  // 初次與週期性掃描（SPA 換頁、延遲載入的播放器）
  scan();
  setInterval(scan, 2000);
})();
