const net = require("net");

const PATHS = ["/stream1", "/cam/realmonitor?channel=1&subtype=0", "/Streaming/Channels/101"];

function brandFromReply(reply) {
  if (/realm="Login to /i.test(reply)) return "dahua";
  if (/realm="[^"]*(tp-?link|vigi|tapo)/i.test(reply)) return "tapo";
  if (/realm="(IP Camera\(|[^"]*hikvision)/i.test(reply)) return "hikvision";
  return "";
}

// Asks for a stream without any password, so it can never lock the camera's account.
function describe(host, port, path, timeoutMs) {
  return new Promise((resolve) => {
    let reply = "";
    const sock = net.connect({ host, port });
    const done = () => {
      sock.destroy();
      resolve(reply);
    };
    sock.setTimeout(timeoutMs, done);
    sock.on("error", done);
    sock.on("close", done);
    sock.on("connect", () => sock.write(`DESCRIBE rtsp://${host}:${port}${path} RTSP/1.0\r\nCSeq: 1\r\nAccept: application/sdp\r\n\r\n`));
    sock.on("data", (d) => {
      reply += d;
      if (reply.includes("\r\n\r\n")) done();
    });
  });
}

// Returns the company read from the camera itself, or "" when it does not say.
async function detectBrand(host, port = 554, timeoutMs = 2000) {
  if (!host) return "";
  for (const path of PATHS) {
    const reply = await describe(host, Number(port) || 554, path, timeoutMs);
    const brand = brandFromReply(reply);
    if (brand || !reply) return brand;
  }
  return "";
}

module.exports = { detectBrand, brandFromReply };
