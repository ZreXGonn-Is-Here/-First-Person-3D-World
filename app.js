const STORAGE = {
  devices: "phonewatch_devices_v1",
  events: "phonewatch_events_v1",
};
const MAX_EVENTS = 25;
const $ = (id) => document.getElementById(id);

function readArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

let devices = readArray(STORAGE.devices);
let events = readArray(STORAGE.events);

// This demo can enroll only the browser that is currently open.
// Consolidate duplicate rows created by earlier versions.
if (devices.length > 1) {
  devices = [devices[0]];
  events.unshift({
    s: "Previous demo entries consolidated into one browser",
    t: new Date().toLocaleString(),
  });
}
events = events.slice(0, MAX_EVENTS);

function showNotice(message) {
  const notice = $("notice");
  notice.textContent = message;
  notice.hidden = !message;
}

function save() {
  try {
    localStorage.setItem(STORAGE.devices, JSON.stringify(devices));
    localStorage.setItem(STORAGE.events, JSON.stringify(events));
    return true;
  } catch {
    showNotice("Browser storage is unavailable or full. Changes may not be saved.");
    return false;
  }
}

function addEvent(message) {
  events.unshift({ s: message, t: new Date().toLocaleString() });
  events = events.slice(0, MAX_EVENTS);
  save();
  render();
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function render() {
  $("deviceCount").textContent = String(devices.length);
  $("onlineCount").textContent = String(devices.filter((d) => d.online).length);
  $("eventCount").textContent = String(events.length);

  const list = $("deviceList");
  list.replaceChildren();

  for (const device of devices) {
    const card = make("article", "device");
    const name = make("b", "", device.name || "This browser");
    const status = make(
      "span",
      device.online ? "online" : "online offline",
      device.online ? "● ONLINE" : "● OFFLINE",
    );
    const details = make(
      "small",
      "",
      `${device.platform || "Browser"} · Battery ${device.battery || "Unavailable"} · Updated ${device.updated || "—"}`,
    );
    const remove = make("button", "quiet", "Remove");
    remove.type = "button";
    remove.setAttribute("aria-label", "Remove this browser from the dashboard");
    remove.addEventListener("click", () => {
      devices = [];
      addEvent("This browser was removed");
      render();
    });

    card.append(name, status, details, remove);
    list.append(card);
  }

  $("empty").classList.toggle("hidden", devices.length > 0);
  $("addBtn").disabled = devices.length > 0;
  $("addBtn").textContent = devices.length > 0 ? "Device registered" : "＋ Add this device";

  const log = $("log");
  log.replaceChildren();
  if (events.length === 0) {
    log.append(make("div", "entry", "No activity recorded."));
  } else {
    for (const event of events) {
      const row = make("div", "entry", event.s || "Event");
      row.append(make("small", "", event.t || ""));
      log.append(row);
    }
  }
}

function persistDevice(device) {
  const current = devices.find((item) => item.id === device.id);
  if (!current) return;
  current.battery = device.battery;
  current.updated = new Date().toLocaleString();
  save();
  render();
}

async function refreshBattery(deviceId) {
  if (typeof navigator.getBattery !== "function") return;
  try {
    const battery = await navigator.getBattery();
    const update = () => {
      const device = devices.find((item) => item.id === deviceId);
      if (!device) return;
      persistDevice({
        id: deviceId,
        battery: `${Math.round(battery.level * 100)}%`,
      });
    };
    update();
    battery.addEventListener("levelchange", update);
  } catch {
    // Battery information is optional and is not supported by every browser.
  }
}

function setOnlineStatus(online) {
  const device = devices[0];
  if (!device || device.online === online) return;
  device.online = online;
  device.updated = new Date().toLocaleString();
  addEvent(online ? "This browser is online" : "This browser is offline");
}

function openModal() {
  if (devices.length > 0) return;
  $("modal").classList.remove("hidden");
  $("modal").setAttribute("aria-hidden", "false");
  $("consent").focus();
}

function closeModal() {
  $("modal").classList.add("hidden");
  $("modal").setAttribute("aria-hidden", "true");
  $("consent").checked = false;
  $("confirm").disabled = true;
  $("addBtn").focus();
}

$("addBtn").addEventListener("click", openModal);
$("close").addEventListener("click", closeModal);
$("consent").addEventListener("change", (event) => {
  $("confirm").disabled = !event.target.checked;
});

$("confirm").addEventListener("click", () => {
  if (!$("consent").checked || devices.length > 0) return;

  const id = globalThis.crypto?.randomUUID?.()
    || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const device = {
    id,
    name: "This browser",
    platform: navigator.userAgentData?.platform || navigator.platform || "Browser",
    online: navigator.onLine,
    battery: "Unavailable",
    updated: new Date().toLocaleString(),
  };

  devices = [device];
  save();
  addEvent("Consent granted; this browser was registered");
  closeModal();
  refreshBattery(id);
});

$("clearLog").addEventListener("click", () => {
  events = [];
  save();
  render();
});

$("modal").addEventListener("click", (event) => {
  if (event.target === $("modal")) closeModal();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !$("modal").classList.contains("hidden")) {
    closeModal();
  }
});

window.addEventListener("online", () => setOnlineStatus(true));
window.addEventListener("offline", () => setOnlineStatus(false));

// Refresh the displayed status when the page is reopened.
if (devices.length > 0) {
  devices[0].online = navigator.onLine;
  devices[0].updated = new Date().toLocaleString();
  save();
  refreshBattery(devices[0].id);
}

if (events.length === 0) {
  events = [
    { s: "PhoneWatch demo initialized", t: new Date().toLocaleString() },
    { s: "Local-only browser storage is active", t: new Date().toLocaleString() },
  ];
  save();
}

render();