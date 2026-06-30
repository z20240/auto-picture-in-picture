// Service worker: single source of truth for settings.
// Stores { enabled, blocklist } in chrome.storage.sync, answers GET_SETTINGS,
// and re-broadcasts to all tabs when the popup changes a setting.
const DEFAULTS = { enabled: true, blocklist: [] };

async function getSettings() {
  const s = await chrome.storage.sync.get(DEFAULTS);
  return {
    enabled: s.enabled !== false,
    blocklist: Array.isArray(s.blocklist) ? s.blocklist : [],
  };
}

async function broadcast() {
  const settings = await getSettings();
  const tabs = await chrome.tabs.query({});
  for (const t of tabs) {
    if (t.id == null) continue;
    chrome.tabs
      .sendMessage(t.id, { type: "SETTINGS_UPDATE", ...settings })
      .catch(() => {}); // tabs without our content script will reject — ignore
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "GET_SETTINGS") {
    getSettings().then(sendResponse);
    return true; // keep the message channel open for the async response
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
