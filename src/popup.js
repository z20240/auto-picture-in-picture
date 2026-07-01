const DEFAULTS = { enabled: true, blocklist: [] };

const t = (key) => chrome.i18n.getMessage(key);

function applyStaticI18n() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const msg = t(el.getAttribute("data-i18n"));
    if (msg) el.textContent = msg;
  });
}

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
  document.getElementById("host").textContent = host || t("notApplicable");

  const btn = document.getElementById("siteToggle");
  const blocked = host && blocklist.indexOf(host) !== -1;
  btn.textContent = !host ? "—" : blocked ? t("enableOnSite") : t("disableOnSite");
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

applyStaticI18n();
load();
