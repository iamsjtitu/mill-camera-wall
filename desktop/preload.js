const { contextBridge, ipcRenderer } = require("electron");

const call = async (channel, ...args) => {
  const res = await ipcRenderer.invoke(channel, ...args);
  if (!res.ok) throw new Error(res.error);
  return res.data;
};

contextBridge.exposeInMainWorld("nvr", {
  isDemo: false,
  status: () => call("auth:status"),
  setup: (pw) => call("auth:setup", pw),
  unlock: (pw) => call("auth:unlock", pw),
  lock: () => call("auth:lock"),
  changePassword: (oldPw, newPw) => call("auth:change", oldPw, newPw),
  getState: () => call("state:get"),
  saveCamera: (cam) => call("camera:save", cam),
  addCameras: (list) => call("camera:addMany", list),
  addNvr: (nvr) => call("camera:addNvr", nvr),
  removeCamera: (id) => call("camera:remove", id),
  testCamera: (cam) => call("camera:test", cam),
  scan: () => call("network:scan"),
  startStream: (camId, opts, onMessage) => {
    const id = crypto.randomUUID();
    ipcRenderer.on(`stream:${id}`, (_e, msg) => onMessage(msg));
    call("stream:start", id, camId, opts).catch((e) => onMessage({ type: "error", message: e.message }));
    return () => {
      ipcRenderer.removeAllListeners(`stream:${id}`);
      call("stream:stop", id);
    };
  },
  grabFrame: (id) => call("photo:grab", id),
  savePhoto: (id, bytes, zoom) => call("photo:save", id, bytes, zoom),
  listPhotos: () => call("photos:list"),
  setRecording: (id, on) => call("record:set", id, on),
  remoteStatus: () => call("remote:status"),
  saveRemote: (input) => call("remote:save", input),
  swapCameras: (a, b) => call("camera:swap", a, b),
  setLabels: (list) => call("camera:labels", list),
  onClip: (listener) => {
    const forward = (_e, result) => listener(result);
    ipcRenderer.on("clip:done", forward);
    return () => ipcRenderer.removeListener("clip:done", forward);
  },
  listRecordings: () => call("recordings:list"),
  showFile: (file) => call("file:show", file),
  openRecording: (file) => call("recordings:open", file),
  deleteRecording: (file) => call("recordings:delete", file),
  saveSettings: (patch) => call("settings:save", patch),
  pickFolder: () => call("settings:pickFolder"),
  openFolder: () => call("settings:openFolder"),
  updateStatus: () => call("update:status"),
  checkUpdate: () => call("update:check"),
  installUpdate: () => call("update:install"),
  onUpdate: (listener) => {
    const forward = (_e, state) => listener(state);
    ipcRenderer.on("update:state", forward);
    return () => ipcRenderer.removeListener("update:state", forward);
  },
});
