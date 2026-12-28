const fs = require("fs");
const crypto = require("crypto");
const { BRANDS, ALLOWED_URL, buildUrl } = require("./rtsp");

const hash = (password, salt) => crypto.scryptSync(password, salt, 32).toString("hex");
const maskUrl = (url = "") => url.replace(/\/\/[^/]*@/, "//***@").replace(/password=[^&]*/i, "password=***");
const HOST = /^[a-zA-Z0-9.-]+$/;

function createStore({ file, defaultFolder, encrypt, decrypt }) {
  const data = { auth: null, remote: null, cameras: [], settings: { millName: "Meri Mill", autoStart: false, folder: defaultFolder } };
  if (fs.existsSync(file)) {
    try {
      Object.assign(data, JSON.parse(fs.readFileSync(file, "utf8")));
    } catch {
      fs.copyFileSync(file, `${file}.bad`);
    }
  }

  const persist = () => {
    fs.writeFileSync(`${file}.tmp`, JSON.stringify(data, null, 2));
    fs.renameSync(`${file}.tmp`, file);
  };
  const find = (id) => data.cameras.find((c) => c.id === id);
  const secretOf = (cam) => (cam?.secret ? JSON.parse(decrypt(cam.secret)) : {});

  const publicCamera = ({ secret, ...cam }) => {
    const s = secretOf({ secret });
    return { ...cam, hasPassword: !!s.password, mainUrlMasked: maskUrl(s.mainUrl), subUrlMasked: maskUrl(s.subUrl) };
  };

  // Validates form input; blank secret fields keep the saved value.
  function prepare(input) {
    const old = find(input.id);
    const prev = secretOf(old);
    const brand = BRANDS.includes(input.brand) ? input.brand : "dahua";
    const secret = {
      password: input.password || prev.password || "",
      mainUrl: (input.mainUrl || prev.mainUrl || "").trim(),
      subUrl: (input.subUrl || prev.subUrl || "").trim(),
    };
    const host = (input.host || "").trim();
    if (brand === "manual") {
      if (!ALLOWED_URL.test(secret.mainUrl)) throw new Error("Camera link rtsp:// ya http:// se shuru hona chahiye");
      if (secret.subUrl && !ALLOWED_URL.test(secret.subUrl)) throw new Error("Sub stream link sahi nahi hai");
    } else if (!HOST.test(host)) {
      throw new Error("IP address sahi likhein (jaise 192.168.1.64)");
    }
    const cam = {
      id: old?.id || `cam-${crypto.randomBytes(5).toString("hex")}`,
      name: (input.name || "").trim() || `Camera ${data.cameras.length + 1}`,
      zone: (input.zone || "").trim(),
      brand,
      host: brand === "manual" ? "" : host,
      port: Number(input.port) || 554,
      channel: Number(input.channel) || 1,
      username: (input.username ?? old?.username ?? "").trim(),
      rev: (old?.rev || 0) + 1,
    };
    return { cam, secret };
  }

  function saveCamera(input) {
    const { cam, secret } = prepare(input);
    const stored = { ...cam, secret: encrypt(JSON.stringify(secret)) };
    const index = data.cameras.findIndex((c) => c.id === cam.id);
    if (index >= 0) data.cameras[index] = stored;
    else data.cameras.push(stored);
    persist();
    return publicCamera(stored);
  }

  return {
    hasPassword: () => !!data.auth,
    setPassword(password) {
      if (!password || password.length < 4) throw new Error("Password kam se kam 4 akshar ka ho");
      const salt = crypto.randomBytes(16).toString("hex");
      data.auth = { salt, hash: hash(password, salt) };
      persist();
    },
    checkPassword: (password) =>
      !!data.auth && crypto.timingSafeEqual(
        Buffer.from(hash(String(password), data.auth.salt), "hex"), Buffer.from(data.auth.hash, "hex")),
    cameras: () => data.cameras.map(publicCamera),
    saveCamera,
    // Cameras already in the list get the new password and company instead of being skipped.
    addCameras(list) {
      const key = (c) => `${c.host}|${c.port || 554}|${c.channel || 1}`;
      const existing = new Map(data.cameras.filter((c) => c.host).map((c) => [key(c), c.id]));
      let added = 0;
      let updated = 0;
      for (const item of list) {
        const old = find(existing.get(key(item)));
        if (old && !item.password) continue;
        if (old) {
          const { id, name, zone, host, port, channel } = old;
          saveCamera({ id, name, zone, host, port, channel, brand: item.brand, username: item.username, password: item.password });
          updated += 1;
          continue;
        }
        existing.set(key(item), saveCamera({ ...item, id: undefined }).id);
        added += 1;
      }
      return { added, updated, skipped: list.length - added - updated };
    },
    setBrand(id, brand) {
      const cam = find(id);
      if (!cam || cam.brand === brand || !BRANDS.includes(brand)) return;
      cam.brand = brand;
      cam.rev = (cam.rev || 0) + 1;
      persist();
    },
    removeCamera(id) {
      data.cameras = data.cameras.filter((c) => c.id !== id);
      persist();
    },
    swapCameras(a, b) {
      const i = data.cameras.findIndex((c) => c.id === a);
      const j = data.cameras.findIndex((c) => c.id === b);
      if (i < 0 || j < 0) return;
      [data.cameras[i], data.cameras[j]] = [data.cameras[j], data.cameras[i]];
      persist();
    },
    // Renames cameras / assigns areas without restarting their streams.
    setLabels(list) {
      for (const { id, name, zone } of list) {
        const cam = find(id);
        if (!cam) continue;
        if (name !== undefined) cam.name = String(name).trim().slice(0, 60) || cam.name;
        if (zone !== undefined) cam.zone = String(zone).trim().slice(0, 40);
      }
      persist();
    },
    url(id, quality) {
      const cam = find(id);
      if (!cam) throw new Error("Camera nahi mila");
      return buildUrl(cam, secretOf(cam), quality);
    },
    draftUrl(input) {
      const { cam, secret } = prepare(input);
      return buildUrl(cam, secret, "main");
    },
    settings: () => ({ ...data.settings }),
    // kept apart from settings so the tunnel token never reaches any screen
    remote() {
      const r = data.remote || {};
      return { enabled: !!r.enabled, hostname: r.hostname || "", token: r.token ? decrypt(r.token) : "" };
    },
    saveRemote({ enabled, hostname, token }) {
      data.remote = { enabled: !!enabled, hostname, token: token ? encrypt(token) : "" };
      persist();
    },
    saveSettings(patch) {
      if (patch.millName !== undefined) data.settings.millName = String(patch.millName).trim().slice(0, 60);
      if (patch.trayLock !== undefined) data.settings.trayLock = !!patch.trayLock;
      if (patch.autoStart !== undefined) data.settings.autoStart = !!patch.autoStart;
      if (patch.folder) data.settings.folder = patch.folder;
      persist();
    },
  };
}

module.exports = { createStore };
