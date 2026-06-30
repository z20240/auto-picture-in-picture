// MAIN-world content script. Registers Chrome's Media Session auto-PiP handler
// on the qualifying primary video so that switching tabs auto-enters PiP.
// Reads its enable-state from the isolated-world bridge via postMessage.
(function () {
  var TAG = "__AUTO_PIP__";
  var L = globalThis.AutoPipLogic;
  var enabled = true; // fail-open default until the bridge reports otherwise
  var registeredVideo = null;

  if (
    !("pictureInPictureEnabled" in document) ||
    !("mediaSession" in navigator) ||
    !L
  )
    return;

  function elSize(v) {
    return {
      width: v.clientWidth || v.videoWidth,
      height: v.clientHeight || v.videoHeight,
    };
  }

  function videoState(v) {
    var s = elSize(v);
    return {
      paused: v.paused,
      ended: v.ended,
      readyState: v.readyState,
      muted: v.muted,
      volume: v.volume,
      width: s.width,
      height: s.height,
    };
  }

  function clearHandler() {
    try {
      navigator.mediaSession.setActionHandler("enterpictureinpicture", null);
    } catch (e) {}
    registeredVideo = null;
  }

  function register(video) {
    if (video === registeredVideo) return;
    registeredVideo = video;
    try {
      navigator.mediaSession.setActionHandler(
        "enterpictureinpicture",
        async function () {
          try {
            await video.requestPictureInPicture();
          } catch (e) {}
        }
      );
    } catch (e) {}
  }

  function scan() {
    if (!enabled) {
      clearHandler();
      return;
    }
    var vp = { w: window.innerWidth, h: window.innerHeight };
    var candidates = [].slice
      .call(document.querySelectorAll("video"))
      .filter(function (v) {
        return L.shouldAutoPip(videoState(v), vp);
      })
      .map(function (v) {
        var s = elSize(v);
        return { width: s.width, height: s.height, _el: v };
      });

    var primary = L.pickPrimaryVideo(candidates);
    if (primary) register(primary._el);
    else clearHandler();
  }

  window.addEventListener("message", function (e) {
    if (e.source !== window || !e.data || e.data.__tag !== TAG) return;
    enabled = e.data.enabled !== false;
    scan();
  });

  document.addEventListener(
    "playing",
    function (e) {
      if (e.target instanceof HTMLVideoElement) scan();
    },
    true
  );

  scan();
  setInterval(scan, 2000);
})();
