import { demoUpdater } from "./demoUpdater";

const img = (id) => `https://images.unsplash.com/photo-${id}?crop=entropy&cs=srgb&fm=jpg&q=60&w=640`;
const IMAGES = ["1496368077930-c1e31b4e5b44", "1610891015188-5369212db097", "1553413077-190dd305871c",
  "1581091212991-8891c7d4bd9b", "1627309366653-2dedc084cdf1", "1586528116022-aeda1613c63d",
  "1557597774-9d273605dfa9", "1618482914248-29272d021005"].map(img);
const NAMES = [["Main Gate", "Entry"], ["Loom Section 1", "Shed A"], ["Kapas Godown", "Godown"],
  ["Packing Line", "Packing"], ["Godown B Rack", "Godown"], ["Dispatch Path", "Dispatch"],
  ["Transformer Panel", "Bijli"], ["Peeche ka Gate", "Boundary"], ["Boiler Room", "Boiler"], ["Cash Room", "Office"]];

let seq = 0;
const make = (input) => {
  seq += 1;
  return {
    id: `cam-${seq}`, brand: "hikvision", port: 554, channel: 1, username: "admin", recordingSince: 0,
    rev: 1, hasPassword: true, ...input, password: undefined, preview: IMAGES[seq % IMAGES.length],
  };
};

let cameras = Array.from({ length: 20 }, (_, i) => make({
  name: `${NAMES[i % 10][0]}${i >= 10 ? " 2" : ""}`, zone: NAMES[i % 10][1], host: `192.168.1.${101 + i}`,
}));
let settings = { millName: "Demo Mill", autoStart: false, trayLock: true, folder: "D:\\MillCamera" };
const clipListeners = new Set();
let photos = null;
let password = "1234";
let unlocked = true;
const ok = async (v) => v;
const windowsOnly = async () => {
  throw new Error("Demo hai - ye sirf Windows software mein chalega");
};

export const demoApi = {
  ...demoUpdater,
  isDemo: true,
  status: () => ok({ unlocked, hasPassword: true }),
  setup: windowsOnly,
  unlock: async (pw) => {
    if (pw !== password) throw new Error("Password galat hai");
    unlocked = true;
  },
  lock: async () => { unlocked = false; },
  changePassword: async (oldPw, newPw) => {
    if (oldPw !== password) throw new Error("Purana password galat hai");
    if (newPw.length < 4) throw new Error("Password kam se kam 4 akshar ka ho");
    password = newPw;
  },
  getState: () => ok({ cameras: [...cameras], settings: { ...settings } }),
  saveCamera: async (input) => {
    if (input.id) cameras = cameras.map((c) => (c.id === input.id ? { ...c, ...input, password: undefined } : c));
    else cameras = [...cameras, make(input)];
  },
  addCameras: async (list) => {
    const key = (c) => `${c.host}|${c.channel || 1}`;
    const hosts = new Set(cameras.map(key));
    const fresh = list.filter((c) => !hosts.has(key(c)));
    const updated = list.filter((c) => hosts.has(key(c)) && c.password).length;
    cameras = [...cameras, ...fresh.map((c) => make({ ...c, brand: c.brand === "auto" ? "dahua" : c.brand }))];
    return { added: fresh.length, updated, skipped: list.length - fresh.length - updated };
  },
  addNvr: async ({ prefix, ...common }) => {
    await new Promise((r) => setTimeout(r, 1200));
    return demoApi.addCameras(Array.from({ length: 8 }, (_, i) => ({ ...common, channel: i + 1, name: `${prefix} ${i + 1}` })));
  },
  removeCamera: async (id) => { cameras = cameras.filter((c) => c.id !== id); },
  testCamera: windowsOnly,
  scan: () => new Promise((resolve) => setTimeout(() => resolve([119, 120, 121, 122, 123, 124].map((n) => (
    { ip: `192.168.1.${n}`, name: "Sample camera", brand: n % 2 ? "tapo" : "dahua", onvif: true }))), 1200)),
  grabFrame: windowsOnly,
  savePhoto: windowsOnly,
  listPhotos: () => ok(photos ?? (photos = cameras.slice(0, 6).map((c, i) => ({
    camName: c.name, zoom: i === 1, file: `demo-${i}.jpg`, url: c.preview,
    date: new Date().toLocaleDateString("sv"), start: `${new Date().toLocaleDateString("sv")} 10:${i}5:00`,
  })))),
  setRecording: async (id, on) => {
    cameras = cameras.map((c) => (c.id === id ? { ...c, recordingSince: on ? Date.now() : 0 } : c));
    if (!on) clipListeners.forEach((l) => l({ camId: id, demo: true }));
  },
  onClip: (listener) => {
    clipListeners.add(listener);
    return () => clipListeners.delete(listener);
  },
  remoteStatus: () => ok({ enabled: false, hostname: "", hasToken: false, port: 8787, state: "off", message: "" }),
  saveRemote: windowsOnly,
  swapCameras: async (a, b) => {
    const byId = (id) => cameras.find((c) => c.id === id);
    const [first, second] = [byId(a), byId(b)];
    cameras = cameras.map((c) => (c.id === a ? second : c.id === b ? first : c));
  },
  setLabels: async (list) => {
    cameras = cameras.map((c) => ({ ...c, ...list.find((l) => l.id === c.id) }));
  },
  listRecordings: () => ok(cameras.slice(0, 4).map((c, i) => ({
    camName: c.name, file: `demo-${i}.mp4`, size: (12 + i * 5) * 1024 ** 2,
    date: new Date().toLocaleDateString("sv"), start: `${new Date().toLocaleDateString("sv")} 09:${i}0:00`,
  }))),
  showFile: windowsOnly,
  openRecording: windowsOnly,
  deleteRecording: async (file) => {
    if (!file.endsWith(".jpg")) await windowsOnly();
    photos = photos.filter((p) => p.file !== file);
  },
  saveSettings: async (patch) => { settings = { ...settings, ...patch }; },
  pickFolder: windowsOnly,
  openFolder: windowsOnly,
};
