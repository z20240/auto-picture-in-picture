const DEFAULTS = { enabled: true, blocklist: [] };

const t = (key) => chrome.i18n.getMessage(key);

function applyStaticI18n() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const msg = t(el.getAttribute("data-i18n"));
    if (msg) el.textContent = msg;
  });
  document.title = t("settingsHeading");
}

function notifyChanged() {
  chrome.runtime.sendMessage({ type: "SETTINGS_CHANGED" });
}

async function getSettings() {
  const s = await chrome.storage.sync.get(DEFAULTS);
  return {
    enabled: s.enabled !== false,
    blocklist: Array.isArray(s.blocklist) ? s.blocklist : [],
  };
}

async function removeHost(host) {
  const { blocklist } = await getSettings();
  await chrome.storage.sync.set({ blocklist: blocklist.filter((h) => h !== host) });
  notifyChanged();
  render();
}

async function render() {
  const { enabled, blocklist } = await getSettings();

  const toggle = document.getElementById("enabled");
  toggle.checked = enabled;
  toggle.onchange = async (e) => {
    await chrome.storage.sync.set({ enabled: e.target.checked });
    notifyChanged();
  };

  const list = document.getElementById("list");
  const empty = document.getElementById("empty");
  list.innerHTML = "";

  if (blocklist.length === 0) {
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  for (const host of blocklist) {
    const li = document.createElement("li");

    const span = document.createElement("span");
    span.className = "host";
    span.textContent = host;

    const btn = document.createElement("button");
    btn.className = "remove";
    btn.textContent = t("remove");
    btn.onclick = () => removeHost(host);

    li.appendChild(span);
    li.appendChild(btn);
    list.appendChild(li);
  }
}

// Keep the page in sync if settings change elsewhere (e.g. via the popup).
chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === "sync") render();
});

applyStaticI18n();
render();
