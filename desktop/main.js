const { app, BrowserWindow, ipcMain, Menu, safeStorage, shell, dialog, powerSaveBlocker } = require("electron");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { createStore } = require("./lib/store");
const { runOnce } = require("./lib/ffmpeg");
const { startStream } = require("./lib/stream");
const { createRecorder, listRecordings, cleanup } = require("./lib/recorder");
const { discover, portOpen } = require("./lib/discovery");
const { findChannels } = require("./lib/nvr");
const { createUpdater } = require("./lib/updater");

const ffmpeg = app.isPackaged ? path.join(process.resourcesPath, "ffmpeg.exe") : require("ffmpeg-static");
const streams = new Map();
let store;
let recorder;
let win;
let updater;
let unlocked = false;
let installingUpdate = false;

function initStore() {
  const secure = safeStorage.isEncryptionAvailable();
  store = createStore({
    file: path.join(app.getPath("userData"), "config.json"),
    defaultFolder: path.join(app.getPath("videos"), "MillCamera"),
    encrypt: (s) => (secure ? safeStorage.encryptString(s) : Buffer.from(s)).toString("base64"),
    decrypt: (s) => {
      const buf = Buffer.from(s, "base64");
      return secure ? safeStorage.decryptString(buf) : buf.toString();
    },
  });
  recorder = createRecorder({ ffmpeg, getFolder: () => store.settings().folder, getUrl: (id) => store.url(id, "main") });
}

const stopStreams = () => {
  streams.forEach((stop) => stop());
  streams.clear();
};

function handle(channel, fn, { open = false } = {}) {
  ipcMain.handle(channel, async (_event, ...args) => {
    try {
      if (!open && !unlocked) throw new Error("Software lock hai");
      return { ok: true, data: await fn(...args) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
}

function insideFolder(file) {
  const rel = path.relative(store.settings().folder, file);
  if (rel.startsWith("..") || path.isAbsolute(rel) || !file.endsWith(".mp4")) throw new Error("File nahi mili");
  return file;
}

function setRecording(id, on) {
  const ids = id === "all" ? store.cameras().map((c) => c.id) : [id];
  ids.forEach((camId) => {
    store.setRecord(camId, on);
    recorder.stop(camId);
    if (on) recorder.start(camId);
  });
}

async function snapshot(id) {
  const cam = store.cameras().find((c) => c.id === id);
  if (!cam) throw new Error("Camera nahi mila");
  const dir = path.join(store.settings().folder, "Snapshots");
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toLocaleString("sv").replace(/[: ]/g, "-");
  const file = path.join(dir, `${cam.name.replace(/[^\p{L}\p{N} _-]/gu, "_")}_${stamp}.jpg`);
  await runOnce(ffmpeg, store.url(id, "main"), ["-frames:v", "1", "-q:v", "2", "-update", "1", "-y", file]);
  return { file };
}

async function addNvr({ prefix, ...common }) {
  const host = String(common.host || "").trim();
  const draft = (channel) => ({ ...common, host, channel });
  store.draftUrl(draft(1));
  if (!(await portOpen(host, Number(common.port) || 554, 3000))) {
    throw new Error("DVR/NVR se connection nahi ho raha - IP aur network check karein");
  }
  const channels = await findChannels((ch) =>
    runOnce(ffmpeg, store.draftUrl(draft(ch)), ["-map", "0:v:0", "-frames:v", "1", "-f", "null", "-"], 10000));
  return store.addCameras(channels.map((ch) => ({ ...draft(ch), name: `${prefix || "Camera"} ${ch}` })));
}

function registerAuth() {
  const open = { open: true };
  handle("auth:status", () => ({ unlocked, hasPassword: store.hasPassword() }), open);
  handle("auth:setup", (pw) => {
    if (store.hasPassword()) throw new Error("Password pehle se set hai");
    store.setPassword(pw);
    unlocked = true;
  }, open);
  handle("auth:unlock", async (pw) => {
    if (!store.checkPassword(pw)) {
      await new Promise((r) => setTimeout(r, 1000));
      throw new Error("Password galat hai");
    }
    unlocked = true;
  }, open);
  handle("auth:lock", () => {
    unlocked = false;
    stopStreams();
  }, open);
  handle("auth:change", (oldPw, newPw) => {
    if (!store.checkPassword(oldPw)) throw new Error("Purana password galat hai");
    store.setPassword(newPw);
  });
}

function registerCameras() {
  handle("state:get", () => ({
    settings: store.settings(),
    cameras: store.cameras().map((c) => ({ ...c, recError: recorder.error(c.id) })),
  }));
  handle("camera:save", (input) => {
    const cam = store.saveCamera(input);
    if (cam.record) setRecording(cam.id, true);
    return cam;
  });
  handle("camera:addMany", (list) => store.addCameras(list));
  handle("camera:addNvr", addNvr);
  handle("camera:remove", (id) => {
    recorder.stop(id);
    store.removeCamera(id);
  });
  handle("camera:test", (input) => runOnce(ffmpeg, store.draftUrl(input), ["-frames:v", "1", "-f", "null", "-"]));
  handle("network:scan", () => discover());
  handle("stream:start", (streamId, camId, opts) => {
    const url = store.url(camId, opts.quality);
    streams.set(streamId, startStream({
      ffmpeg,
      url,
      transcode: !!opts.transcode,
      onMessage: (msg) => !win.isDestroyed() && win.webContents.send(`stream:${streamId}`, msg),
    }));
  });
  handle("stream:stop", (streamId) => {
    streams.get(streamId)?.();
    streams.delete(streamId);
  }, { open: true });
}

function registerFiles() {
  handle("snapshot", snapshot);
  handle("record:set", setRecording);
  handle("recordings:list", () => {
    const names = Object.fromEntries(store.cameras().map((c) => [c.id, c.name]));
    return listRecordings(store.settings().folder).map((r) => ({
      ...r, camName: names[r.camId] || "Hataya gaya camera", url: pathToFileURL(r.file).href,
    }));
  });
  handle("file:show", (file) => shell.showItemInFolder(path.normalize(file)));
  handle("recordings:open", (file) => shell.openPath(insideFolder(file)));
  handle("recordings:delete", (file) => fs.unlinkSync(insideFolder(file)));
  handle("settings:save", (patch) => store.saveSettings({ millName: patch.millName, maxGB: patch.maxGB }));
  handle("settings:pickFolder", async () => {
    const result = await dialog.showOpenDialog(win, { properties: ["openDirectory", "createDirectory"] });
    if (result.canceled) return null;
    store.saveSettings({ folder: result.filePaths[0] });
    store.cameras().filter((c) => c.record).forEach((c) => setRecording(c.id, true));
    return result.filePaths[0];
  });
  handle("settings:openFolder", () => {
    fs.mkdirSync(store.settings().folder, { recursive: true });
    return shell.openPath(store.settings().folder);
  });
}

function registerUpdater() {
  // Only the installed (Setup.exe) build ships app-update.yml; the portable zip cannot update itself.
  const supported = app.isPackaged && fs.existsSync(path.join(process.resourcesPath, "app-update.yml"));
  updater = createUpdater({
    autoUpdater: supported ? require("electron-updater").autoUpdater : null,
    supported,
    version: app.getVersion(),
    beforeInstall: async () => {
      installingUpdate = true;
      // the installer cannot replace ffmpeg.exe while it is still running
      stopStreams();
      await recorder.stopAll();
      await new Promise((r) => setTimeout(r, 1000));
    },
    onState: (state) => win && !win.isDestroyed() && win.webContents.send("update:state", state),
  });
  handle("update:status", () => updater.state(), { open: true });
  handle("update:check", () => updater.check());
  handle("update:install", () => { updater.install(); });
  updater.schedule();
}

function createWindow() {
  win = new BrowserWindow({
    width: 1366,
    height: 820,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: "#0B0E14",
    title: "Mill Camera",
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true },
  });
  win.maximize();
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  win.webContents.on("did-start-loading", stopStreams);
  win.on("close", (e) => {
    if (installingUpdate || !recorder.count()) return;
    const choice = dialog.showMessageBoxSync(win, {
      type: "warning",
      buttons: ["Band mat karo", "Band karo"],
      defaultId: 0,
      cancelId: 0,
      message: "Recording chal rahi hai. Software band karne par recording ruk jayegi.",
    });
    if (choice === 0) e.preventDefault();
  });
  win.loadFile(path.join(__dirname, "renderer", "index.html"));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (win?.isMinimized()) win.restore();
    win?.focus();
  });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    initStore();
    registerAuth();
    registerCameras();
    registerFiles();
    createWindow();
    registerUpdater();
    powerSaveBlocker.start("prevent-app-suspension");
    store.cameras().filter((c) => c.record).forEach((c) => recorder.start(c.id));
    setInterval(() => cleanup(store.settings().folder, store.settings().maxGB * 1024 ** 3), 60000);
  });
  app.on("window-all-closed", () => app.quit());
  app.on("before-quit", () => {
    stopStreams();
    recorder?.stopAll();
  });
}
