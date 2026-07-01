const DEFAULTS = { enabled: true, blocklist: [] };

async function getCurrentHost() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    return new URL(tab.url).hostname;
  } catch (e) {
    return null;
  }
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
    const next = blocked
      ? blocklist.filter((h) => h !== host)
      : blocklist.concat([host]);
    await chrome.storage.sync.set({ blocklist: next });
    chrome.runtime.sendMessage({ type: "SETTINGS_CHANGED" });
    load();
  };

  document.getElementById("manage").onclick = () => chrome.runtime.openOptionsPage();
}

load();
