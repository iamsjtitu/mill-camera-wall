const http = require("http");
const net = require("net");
const { spawn } = require("child_process");

const freePort = () => new Promise((resolve) => {
  const s = net.createServer().listen(0, "127.0.0.1", () => {
    const { port } = s.address();
    s.close(() => resolve(port));
  });
});

// cloudflared answers 200 on /ready only while it has a live connection to Cloudflare.
const isReady = (port) => new Promise((resolve) => {
  const req = http.get(`http://127.0.0.1:${port}/ready`, (res) => {
    res.resume();
    resolve(res.statusCode === 200);
  });
  req.setTimeout(1500, () => req.destroy());
  req.on("error", () => resolve(false));
  req.on("close", () => resolve(false));
});

function createTunnel({ command, pollMs = 3000, retryMs = 10000 }) {
  let proc = null;
  let poll = null;
  let retry = null;
  let run = 0;
  let status = { state: "off", message: "" };

  async function start(token) {
    await stop();
    const current = ++run;
    const port = await freePort();
    if (current !== run) return;
    status = { state: "connecting", message: "" };
    let log = "";
    proc = spawn(command, ["tunnel", "--no-autoupdate", "--metrics", `127.0.0.1:${port}`, "run"], {
      env: { ...process.env, TUNNEL_TOKEN: token }, stdio: ["ignore", "ignore", "pipe"], windowsHide: true,
    });
    const child = proc;
    child.stderr.on("data", (d) => (log = (log + d).slice(-3000)));
    child.on("error", () => (log = "spawn-failed"));
    child.on("close", () => {
      if (current !== run) return;
      clearInterval(poll);
      let message = "Tunnel band ho gayi - internet check karein";
      if (/token is not valid|invalid tunnel secret|unauthorized/i.test(log)) message = "Tunnel token galat hai";
      if (log === "spawn-failed") message = "cloudflared program nahi mila - software dobara install karein";
      status = { state: "error", message };
      retry = setTimeout(() => start(token), retryMs);
    });
    poll = setInterval(async () => {
      const ok = await isReady(port);
      if (current === run && child.exitCode === null) status = { state: ok ? "connected" : "connecting", message: "" };
    }, pollMs);
  }

  // Resolves once cloudflared has exited.
  function stop() {
    run += 1;
    clearInterval(poll);
    clearTimeout(retry);
    status = { state: "off", message: "" };
    const child = proc;
    proc = null;
    if (!child || child.exitCode !== null || child.signalCode !== null || !child.pid) return Promise.resolve();
    return new Promise((resolve) => {
      child.once("close", resolve);
      child.kill();
    });
  }

  return { start, stop, status: () => status };
}

module.exports = { createTunnel };
