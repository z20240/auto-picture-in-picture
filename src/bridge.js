// Isolated-world bridge. The MAIN-world content script cannot use chrome.*,
// so this script reads settings from the background and relays the EFFECTIVE
// enable-state for the current host into the main world via window.postMessage.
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

  // Initial fetch.
  chrome.runtime.sendMessage({ type: "GET_SETTINGS" }, function (settings) {
    if (chrome.runtime.lastError || !settings) {
      window.postMessage({ __tag: TAG, enabled: true }, "*"); // fail-open
      return;
    }
    push(settings);
  });

  // Live updates broadcast by the background when the popup changes settings.
  chrome.runtime.onMessage.addListener(function (msg) {
    if (msg && msg.type === "SETTINGS_UPDATE") push(msg);
  });
})();
