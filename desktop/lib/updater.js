const { EventEmitter } = require("events");

const RECHECK_MS = 6 * 60 * 60 * 1000;

// Wraps electron-updater into one state object that the UI can show.
function createUpdater({ autoUpdater, supported, version, beforeInstall, onState }) {
  let state = { status: supported ? "idle" : "unsupported", version, newVersion: "", percent: 0, message: "" };
  const set = (patch) => {
    state = { ...state, ...patch };
    onState(state);
  };
  const busy = () => ["checking", "downloading", "installing"].includes(state.status);
  const fail = (message) => set({ status: "error", message, percent: 0 });

  const source = autoUpdater || new EventEmitter();
  source.autoDownload = false;
  source.autoInstallOnAppQuit = false;
  source.on("update-available", (info) => set({ status: "available", newVersion: info.version, message: "" }));
  source.on("update-not-available", () => set({ status: "latest", newVersion: "", message: "" }));
  source.on("download-progress", (p) => set({ status: "downloading", percent: Math.floor(p.percent) }));
  source.on("update-downloaded", async () => {
    set({ status: "installing", percent: 100 });
    try {
      await beforeInstall();
      source.quitAndInstall(true, true);
    } catch {
      fail("Update install nahi ho paya");
    }
  });
  source.on("error", () => fail(state.status === "downloading"
    ? "Update download ruk gaya - internet check karke dobara koshish karein"
    : "Update check nahi ho paya - internet check karein"));

  async function check() {
    if (!supported || busy()) return state;
    set({ status: "checking", message: "" });
    try {
      await source.checkForUpdates();
    } catch {
      fail("Update check nahi ho paya - internet check karein");
    }
    return state;
  }

  async function install() {
    if (!supported || busy() || !state.newVersion) return;
    set({ status: "downloading", percent: 0, message: "" });
    try {
      await source.downloadUpdate();
    } catch {
      fail("Update download ruk gaya - internet check karke dobara koshish karein");
    }
  }

  function schedule() {
    if (!supported) return;
    setTimeout(check, 5000);
    setInterval(check, RECHECK_MS);
  }

  return { check, install, schedule, state: () => state };
}

module.exports = { createUpdater };
