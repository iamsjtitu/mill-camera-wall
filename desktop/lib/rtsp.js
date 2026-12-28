const PATHS = {
  hikvision: (ch) => [`/Streaming/Channels/${ch}01`, `/Streaming/Channels/${ch}02`],
  dahua: (ch) => [`/cam/realmonitor?channel=${ch}&subtype=0`, `/cam/realmonitor?channel=${ch}&subtype=1`],
  uniview: (ch) => [`/unicast/c${ch}/s0/live`, `/unicast/c${ch}/s1/live`],
  tapo: () => ["/stream1", "/stream2"],
  xmeye: (ch, u, p) => [0, 1].map((s) => `/user=${u}&password=${p}&channel=${ch}&stream=${s}.sdp`),
};

const ALLOWED_URL = /^(rtsp|rtsps|http|https):\/\//i;

function buildUrl(cam, secret, quality = "main") {
  if (cam.brand === "manual") {
    return (quality === "sub" && secret.subUrl) || secret.mainUrl;
  }
  const user = cam.username || "";
  const password = secret.password || "";
  const auth = user ? `${encodeURIComponent(user)}:${encodeURIComponent(password)}@` : "";
  const [main, sub] = (PATHS[cam.brand] || PATHS.hikvision)(cam.channel || 1, user, password);
  return `rtsp://${auth}${cam.host}:${cam.port || 554}${quality === "sub" ? sub : main}`;
}

module.exports = { buildUrl, ALLOWED_URL, BRANDS: [...Object.keys(PATHS), "manual"] };
