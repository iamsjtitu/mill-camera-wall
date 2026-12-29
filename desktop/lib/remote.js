const fs = require("fs");
const http = require("http");
const path = require("path");
const { WebSocketServer } = require("ws");
const { createSessions } = require("./sessions");

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".woff2": "font/woff2", ".woff": "font/woff", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json" };
const HEADERS = { "X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "origin-when-cross-origin", "Cache-Control": "no-store" };
const MAX_STREAMS = 40;
const MAX_BUFFERED = 8 * 1024 * 1024;

const cookieToken = (req) => /(?:^|;\s*)mc_session=([a-f0-9]+)/.exec(req.headers.cookie || "")?.[1] || "";
const clientIp = (req) => String(req.headers["cf-connecting-ip"] || req.socket.remoteAddress);
const sameOrigin = (req) => {
  if (!req.headers.origin) return true;
  try {
    return new URL(req.headers.origin).host === req.headers.host;
  } catch {
    return false;
  }
};

const send = (res, status, body, headers = {}) => {
  res.writeHead(status, { ...HEADERS, "Content-Type": "application/json", ...headers });
  res.end(JSON.stringify(body));
};

const readJson = (req) => new Promise((resolve) => {
  let data = "";
  req.on("data", (d) => {
    data += d;
    if (data.length > 2048) req.destroy();
  });
  req.on("end", () => {
    try { resolve(JSON.parse(data)); } catch { resolve({}); }
  });
});

// View-only web server. It listens on this computer only; Cloudflare Tunnel is the way in from outside.
function createRemoteServer({ root, version, checkPassword, getState, startStream }) {
  const sessions = createSessions();
  const sockets = new Map();
  let server = null;

  async function login(req, res) {
    if (!/^application\/json/.test(req.headers["content-type"] || "")) return send(res, 415, { error: "Galat request" });
    const ip = clientIp(req);
    const { password } = await readJson(req);
    if (!sessions.attempt(ip)) return send(res, 429, { error: "Bahut baar galat password. 15 minute baad koshish karein." });
    if (!checkPassword(String(password || ""))) {
      await new Promise((r) => setTimeout(r, 1000));
      return send(res, 401, { error: "Password galat hai" });
    }
    const { token, maxAge } = sessions.create(ip);
    const secure = req.headers["x-forwarded-proto"] === "https" ? "; Secure" : "";
    return send(res, 200, {}, { "Set-Cookie": `mc_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}` });
  }

  function logout(req, res) {
    const token = cookieToken(req);
    sessions.remove(token);
    sockets.forEach((owner, ws) => owner === token && ws.terminate());
    return send(res, 200, {}, { "Set-Cookie": "mc_session=; HttpOnly; Path=/; Max-Age=0" });
  }

  // older TV browsers do not count the live video socket as 'self', so it is named explicitly
  const allowSocket = (html, host) => (/^[a-z0-9.:[\]-]+$/i.test(host || "")
    ? html.replace("default-src 'self';", `default-src 'self'; connect-src 'self' ws://${host} wss://${host};`)
    : html);

  function serveFile(res, pathname, host) {
    const file = path.join(root, pathname === "/" ? "index.html" : path.normalize(pathname));
    const type = TYPES[path.extname(file)];
    if (!file.startsWith(root + path.sep) || !type) return send(res, 404, { error: "Nahi mila" });
    return fs.readFile(file, (err, data) => {
      if (err) return send(res, 404, { error: "Nahi mila" });
      const body = file.endsWith("index.html")
        ? allowSocket(data.toString().replace("<head>", '<head><meta name="millcam-remote" content="1">'), host) : data;
      res.writeHead(200, { ...HEADERS, "Content-Type": type });
      return res.end(body);
    });
  }

  function handle(req, res) {
    // never let the password travel over plain http
    if (req.headers["x-forwarded-proto"] === "http") {
      res.writeHead(301, { Location: `https://${req.headers.host}${req.url}` });
      return res.end();
    }
    const { pathname } = new URL(req.url, "http://localhost");
    if (req.method === "POST" && !sameOrigin(req)) return send(res, 403, { error: "Galat request" });
    if (req.method === "POST" && pathname === "/api/login") return login(req, res);
    if (req.method === "POST" && pathname === "/api/logout") return logout(req, res);
    if (req.method !== "GET") return send(res, 405, { error: "Galat request" });
    const loggedIn = sessions.valid(cookieToken(req));
    if (pathname === "/api/session") return send(res, 200, { loggedIn, version });
    if (pathname === "/api/state") {
      return loggedIn ? send(res, 200, getState()) : send(res, 401, { error: "Login karein" });
    }
    return serveFile(res, pathname, req.headers.host);
  }

  function stream(ws, params) {
    const write = (data) => ws.readyState === ws.OPEN && ws.send(data);
    let stop = () => {};
    ws.on("error", () => {});
    ws.on("close", () => {
      sockets.delete(ws);
      stop();
    });
    const onMessage = ({ type, mime, message, chunk }) => {
      // a viewer on a slow link reconnects at the live point instead of falling behind
      if (ws.bufferedAmount > MAX_BUFFERED) return ws.terminate();
      if (type === "error") {
        write(JSON.stringify({ type, message }));
        return ws.close();
      }
      if (type === "init") write(JSON.stringify({ type, mime }));
      return write(chunk);
    };
    try {
      stop = startStream(params.get("cam"), { quality: params.get("q") === "main" ? "main" : "sub", transcode: params.get("transcode") === "1", level: [1, 2].includes(Number(params.get("level"))) ? Number(params.get("level")) : 0 }, onMessage);
    } catch (e) {
      onMessage({ type: "error", message: e.message });
    }
  }

  return {
    listen(port) {
      return new Promise((resolve, reject) => {
        const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
        server = http.createServer(handle);
        server.on("upgrade", (req, socket, head) => {
          const url = new URL(req.url, "http://localhost");
          const token = cookieToken(req);
          if (url.pathname !== "/ws/stream" || !sameOrigin(req) || !sessions.valid(token) || sockets.size >= MAX_STREAMS) {
            return socket.destroy();
          }
          return wss.handleUpgrade(req, socket, head, (ws) => {
            sockets.set(ws, token);
            stream(ws, url.searchParams);
          });
        });
        server.once("error", reject);
        server.listen(port, "127.0.0.1", () => resolve(server.address().port));
      });
    },
    // Signs every viewer out, e.g. after a password change.
    revokeAll() {
      sessions.clear();
      sockets.forEach((_owner, ws) => ws.terminate());
    },
    close() {
      this.revokeAll();
      const closing = server;
      server = null;
      if (!closing) return Promise.resolve();
      closing.closeAllConnections();
      return new Promise((resolve) => closing.close(() => resolve()));
    },
  };
}

module.exports = { createRemoteServer };
