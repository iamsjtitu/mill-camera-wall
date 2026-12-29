const { app, BrowserWindow, ipcMain, Menu, Tray, safeStorage, shell, dialog, powerSaveBlocker } = require("electron");
const fs = require("fs");
const crypto = require("crypto");
const path = require("path");
const { pathToFileURL } = require("url");
const { createStore } = require("./lib/store");
const { runOnce } = require("./lib/ffmpeg");
const { startStream, startWebStream } = require("./lib/stream");
const { createTray } = require("./lib/tray");
const { createClips, listMedia, mediaPath } = require("./lib/clips");
const { discover, portOpen, guessBrand } = require("./lib/discovery");
const { detectBrand } = require("./lib/detect");
const { findChannels } = require("./lib/nvr");
const { createUpdater } = require("./lib/updater");
const { createRemoteAccess, MIN_PASSWORD } = require("./lib/remoteAccess");

const ffmpeg = app.isPackaged ? path.join(process.resourcesPath, "ffmpeg.exe") : require("ffmpeg-static");
const streams = new Map();
let store;
let clips;
let win;
let updater;
let remote;
let unlocked = false;
let viewOnly = false;
let installingUpdate = false;
let tray;
let quitting = false;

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
  clips = createClips({
    ffmpeg,
    getFolder: () => store.settings().folder,
    onDone: (result) => win && !win.isDestroyed() && win.webContents.send("clip:done", result),
  });
}

const stopStreams = () => {
  streams.forEach((stop) => stop());
  streams.clear();
};

function handle(channel, fn, { open = false, view = false } = {}) {
  ipcMain.handle(channel, async (_event, ...args) => {
    try {
      if (!open && !unlocked && !(view && viewOnly)) throw new Error("Software lock hai");
      return { ok: true, data: await fn(...args) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
}

function insideFolder(file) {
  const rel = path.relative(store.settings().folder, file);
  if (rel.startsWith("..") || path.isAbsolute(rel) || !/\.(mp4|jpg)$/.test(file)) throw new Error("File nahi mili");
  return file;
}

function findCamera(id) {
  const cam = store.cameras().find((c) => c.id === id);
  if (!cam) throw new Error("Camera nahi mila");
  return cam;
}

async function setRecording(id, on) {
  if (!on) return void clips.stop(id);
  clips.start(id, findCamera(id).name, store.url(id, "main"));
}

// The renderer stamps name and time on the frame, then hands it back to savePhoto.
async function grabFrame(id) {
  findCamera(id);
  const tmp = path.join(app.getPath("temp"), `millcam-${crypto.randomUUID()}.jpg`);
  try {
    await runOnce(ffmpeg, store.url(id, "main"), ["-frames:v", "1", "-q:v", "2", "-update", "1", "-y", tmp]);
    return fs.readFileSync(tmp);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

// "auto" company: ask the camera, then go by its name, else CP Plus.
async function resolveBrand(input) {
  if (input.brand !== "auto") return input;
  const brand = (await detectBrand(String(input.host || "").trim(), input.port)) || guessBrand(input.name || "") || "dahua";
  return { ...input, brand };
}

// Corrects cameras that were saved under the wrong company.
async function fixBrands() {
  const seen = new Map();
  for (const cam of store.cameras().filter((c) => c.host)) {
    const at = `${cam.host}:${cam.port}`;
    if (!seen.has(at)) seen.set(at, detectBrand(cam.host, cam.port));
    const brand = await seen.get(at);
    if (brand) store.setBrand(cam.id, brand);
  }
}

async function addNvr({ prefix, ...input }) {
  const common = await resolveBrand(input);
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
  handle("auth:status", () => ({ unlocked, viewOnly, hasPassword: store.hasPassword() }), open);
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
    viewOnly = false;
  }, open);
  handle("auth:lock", () => {
    unlocked = false;
    viewOnly = false;
    stopStreams();
  }, open);
  handle("auth:change", (oldPw, newPw) => {
    if (!store.checkPassword(oldPw)) throw new Error("Purana password galat hai");
    if (store.remote().enabled && String(newPw).length < MIN_PASSWORD) {
      throw new Error("Internet access chalu hai - password kam se kam 8 akshar ka rakhein");
    }
    store.setPassword(newPw);
    remote.revokeAll();
  });
}

function registerCameras() {
  handle("state:get", () => ({
    settings: store.settings(),
    cameras: store.cameras().map((c) => ({ ...c, recordingSince: clips.since(c.id) })),
  }), { view: true });
  handle("camera:save", async (input) => store.saveCamera(await resolveBrand(input)));
  handle("camera:swap", (a, b) => store.swapCameras(a, b));
  handle("camera:labels", (list) => store.setLabels(list));
  handle("camera:addMany", async (list) => store.addCameras(await Promise.all(list.map(resolveBrand))));
  handle("camera:addNvr", addNvr);
  handle("camera:remove", (id) => {
    clips.stop(id);
    store.removeCamera(id);
  });
  handle("camera:test", async (input) =>
    runOnce(ffmpeg, store.draftUrl(await resolveBrand(input)), ["-frames:v", "1", "-f", "null", "-"]));
  handle("network:scan", () => discover());
  handle("stream:start", (streamId, camId, opts) => {
    const url = store.url(camId, opts.quality);
    streams.set(streamId, startStream({
      ffmpeg,
      url,
      hd: opts.quality === "main",
      transcode: !!opts.transcode,
      onMessage: (msg) => !win.isDestroyed() && win.webContents.send(`stream:${streamId}`, msg),
    }));
  }, { view: true });
  handle("stream:stop", (streamId) => {
    streams.get(streamId)?.();
    streams.delete(streamId);
  }, { open: true });
}

function savePhoto(id, bytes, zoom) {
  const name = `${findCamera(id).name}${zoom ? " zoom" : ""}`;
  const file = mediaPath(path.join(store.settings().folder, "Snapshots"), name, "jpg");
  fs.writeFileSync(file, Buffer.from(bytes));
  return { file };
}

const listSaved = (sub, ext, skip) => listMedia(store.settings().folder, sub, ext, skip)
  .map((r) => ({ ...r, url: pathToFileURL(r.file).href }));

function applyAutoStart() {
  if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!store.settings().autoStart, args: ["--autostart"] });
}

function registerFiles() {
  handle("photo:grab", grabFrame);
  handle("photo:save", savePhoto);
  handle("photos:list", () => listSaved("Snapshots", "jpg"));
  handle("record:set", setRecording);
  handle("recordings:list", () => listSaved("Clips", "mp4", clips.activeFiles()));
  handle("file:show", (file) => shell.showItemInFolder(path.normalize(file)));
  handle("recordings:open", (file) => shell.openPath(insideFolder(file)));
  handle("recordings:delete", (file) => fs.unlinkSync(insideFolder(file)));
  handle("settings:save", (patch) => {
    store.saveSettings({ millName: patch.millName, autoStart: patch.autoStart, trayLock: patch.trayLock });
    applyAutoStart();
  });
  handle("settings:pickFolder", async () => {
    const result = await dialog.showOpenDialog(win, { properties: ["openDirectory", "createDirectory"] });
    if (result.canceled) return null;
    store.saveSettings({ folder: result.filePaths[0] });
    return result.filePaths[0];
  });
  handle("settings:openFolder", () => {
    fs.mkdirSync(store.settings().folder, { recursive: true });
    return shell.openPath(store.settings().folder);
  });
}

function registerRemote() {
  remote = createRemoteAccess({
    store,
    command: app.isPackaged ? path.join(process.resourcesPath, "cloudflared.exe") : process.env.CLOUDFLARED || "cloudflared",
    server: {
      root: path.join(__dirname, "renderer"),
      version: app.getVersion(),
      checkPassword: store.checkPassword,
      // internet viewers get names and areas only, never addresses or logins
      getState: () => ({
        settings: { millName: store.settings().millName },
        cameras: store.cameras().map(({ id, name, zone, rev }) => ({ id, name, zone, rev })),
      }),
      startStream: (camId, { quality, transcode, level }, onMessage) =>
        startWebStream({ ffmpeg, url: store.url(camId, quality), quality, transcode, level, onMessage }),
    },
  });
  handle("remote:status", () => remote.status());
  handle("remote:save", (input) => remote.save(input));
  remote.apply();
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
      await clips.stopAll();
      await remote.stop();
      await new Promise((r) => setTimeout(r, 1000));
    },
    onState: (state) => win && !win.isDestroyed() && win.webContents.send("update:state", state),
  });
  handle("update:status", () => updater.state(), { open: true });
  handle("update:check", () => updater.check());
  handle("update:install", () => { updater.install(); });
  updater.schedule();
}

// view-only (auto start) is already locked, so only a full session needs locking
function lockOnHide() {
  if (!unlocked || store.settings().trayLock === false) return;
  unlocked = false;
  stopStreams();
  win.webContents.reload();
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
  // the cross button only hides the window; Exit in the tray menu closes the software
  win.on("close", (e) => {
    if (quitting || installingUpdate) return;
    e.preventDefault();
    win.hide();
    tray.hint();
    lockOnHide();
  });
  win.on("query-session-end", () => (quitting = true));
  win.on("session-end", () => (quitting = true));
  win.loadFile(path.join(__dirname, "renderer", "index.html"));
}

function showWindow() {
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", showWindow);
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    initStore();
    viewOnly = process.argv.includes("--autostart") && !!store.settings().autoStart && store.hasPassword();
    applyAutoStart();
    registerAuth();
    registerCameras();
    registerFiles();
    registerRemote();
    createWindow();
    tray = createTray({ Tray, Menu, icon: path.join(__dirname, "tray.png"), show: showWindow, exit: () => app.quit() });
    registerUpdater();
    fixBrands().catch(() => {});
    powerSaveBlocker.start("prevent-app-suspension");
  });
  app.on("window-all-closed", () => app.quit());
  app.on("before-quit", (e) => {
    // save a running clip before the software closes
    if (!installingUpdate && clips?.count()) {
      e.preventDefault();
      clips.stopAll().then(() => app.quit());
      return;
    }
    quitting = true;
    stopStreams();
    remote?.stop();
    tray?.destroy();
  });
}
