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
