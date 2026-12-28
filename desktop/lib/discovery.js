const dgram = require("dgram");
const net = require("net");
const os = require("os");
const crypto = require("crypto");
const { detectBrand } = require("./detect");

const localIps = () =>
  Object.values(os.networkInterfaces()).flat()
    .filter((i) => i && i.family === "IPv4" && !i.internal && !i.address.startsWith("169.254."))
    .map((i) => i.address);

const probe = () => `<?xml version="1.0" encoding="UTF-8"?>
<e:Envelope xmlns:e="http://www.w3.org/2003/05/soap-envelope" xmlns:w="http://schemas.xmlsoap.org/ws/2004/08/addressing" xmlns:d="http://schemas.xmlsoap.org/ws/2005/04/discovery" xmlns:dn="http://www.onvif.org/ver10/network/wsdl">
<e:Header><w:MessageID>uuid:${crypto.randomUUID()}</w:MessageID><w:To>urn:schemas-xmlsoap-org:ws:2005:04:discovery</w:To><w:Action>http://schemas.xmlsoap.org/ws/2005/04/discovery/Probe</w:Action></e:Header>
<e:Body><d:Probe><d:Types>dn:NetworkVideoTransmitter</d:Types></d:Probe></e:Body></e:Envelope>`;

function guessBrand(text) {
  if (/hikvision/i.test(text)) return "hikvision";
  if (/dahua|cp(%20|.)?plus/i.test(text)) return "dahua";
  if (/uniview|\bunv\b/i.test(text)) return "uniview";
  if (/vigi|tapo|tp-?link/i.test(text)) return "tapo";
  return "";
}

function onvif(address, found, ms) {
  return new Promise((resolve) => {
    const sock = dgram.createSocket({ type: "udp4", reuseAddr: true });
    const done = () => {
      try { sock.close(); } catch { /* already closed */ }
      resolve();
    };
    sock.on("error", done);
    sock.on("message", (msg, from) => {
      const text = msg.toString();
      const name = /onvif:\/\/www\.onvif\.org\/name\/([^\s<]+)/.exec(text)?.[1] || "";
      let label = name;
      try { label = decodeURIComponent(name); } catch { /* keep raw */ }
      found.set(from.address, { ip: from.address, name: label, brand: guessBrand(text), onvif: true });
    });
    sock.bind(0, address, () => {
      const data = Buffer.from(probe());
      try { sock.setMulticastInterface(address); } catch { /* single NIC */ }
      sock.send(data, 3702, "239.255.255.250", (e) => e && done());
      setTimeout(done, ms);
    });
  });
}

const portOpen = (host, port, ms) =>
  new Promise((resolve) => {
    const sock = net.connect({ host, port });
    const finish = (ok) => { sock.destroy(); resolve(ok); };
    sock.setTimeout(ms, () => finish(false));
    sock.on("connect", () => finish(true));
    sock.on("error", () => finish(false));
  });

async function scanPorts(address, found) {
  const base = address.split(".").slice(0, 3).join(".");
  const hosts = Array.from({ length: 254 }, (_, i) => `${base}.${i + 1}`).filter((h) => h !== address);
  const worker = async () => {
    while (hosts.length) {
      const ip = hosts.shift();
      if ((await portOpen(ip, 554, 800)) && !found.has(ip)) {
        found.set(ip, { ip, name: "", brand: "", onvif: false });
      }
    }
  };
  await Promise.all(Array.from({ length: 48 }, worker));
}

async function discover() {
  const found = new Map();
  const ips = localIps();
  await Promise.all(ips.flatMap((ip) => [onvif(ip, found, 3500), scanPorts(ip, found)]));
  // what the camera says about itself beats the name in its discovery reply
  await Promise.all([...found.values()].map(async (device) => {
    device.brand = (await detectBrand(device.ip)) || device.brand;
  }));
  const order = (ip) => ip.split(".").reduce((n, p) => n * 256 + Number(p), 0);
  return [...found.values()].sort((a, b) => order(a.ip) - order(b.ip));
}

module.exports = { discover, portOpen, guessBrand };
