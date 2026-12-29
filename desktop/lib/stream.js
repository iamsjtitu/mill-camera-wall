const { spawn } = require("child_process");
const { inputArgs, explain } = require("./ffmpeg");

const hex = (n) => n.toString(16).padStart(2, "0");
const reverseBits = (n) => parseInt(n.toString(2).padStart(32, "0").split("").reverse().join(""), 2);

// Returns null until the MP4 header (moov) has fully arrived, then the browser codec string.
function detectMime(buf) {
  let offset = 0;
  while (offset + 8 <= buf.length) {
    const size = buf.readUInt32BE(offset);
    if (size < 8 || offset + size > buf.length) return null;
    if (buf.toString("ascii", offset + 4, offset + 8) === "moov") {
      return codecFromMoov(buf.subarray(offset, offset + size));
    }
    offset += size;
  }
  return null;
}

function codecFromMoov(moov) {
  let i = moov.indexOf("avcC");
  if (i > 0) return `video/mp4; codecs="avc1.${hex(moov[i + 5])}${hex(moov[i + 6])}${hex(moov[i + 7])}"`;
  i = moov.indexOf("hvcC");
  if (i > 0) {
    const tier = moov[i + 5] & 0x20 ? "H" : "L";
    const compat = reverseBits(moov.readUInt32BE(i + 6)).toString(16);
    return `video/mp4; codecs="hev1.${moov[i + 5] & 0x1f}.${compat}.${tier}${moov[i + 16]}.B0"`;
  }
  return "unsupported";
}

// Internet profiles: fewer frames leave more bits for each one, so the picture stays sharp.
const PROFILES = {
  clear: { width: 1920, fps: 15, rate: 2000 },
  fast: { width: 960, fps: 12, rate: 700 },
  grid: { width: 640, fps: 12, rate: 400 },
  mini: { width: 320, fps: 8, rate: 150 },
};
// profile per internet level (0 clear, 1 light, 2 lightest); null sends the camera's own video
const LEVELS = { main: ["clear", "fast", "grid"], sub: [null, "grid", "mini"] };

function transcodeArgs({ hd, profile }) {
  const web = PROFILES[profile];
  const width = web ? web.width : hd ? 1920 : 1280;
  return ["-c:v", "libx264", "-preset", web || hd ? "superfast" : "ultrafast", "-tune", "zerolatency",
    "-pix_fmt", "yuv420p", "-g", String(web ? web.fps * 2 : 25), "-vf", `scale='min(${width},iw)':-2`,
    ...(web ? ["-r", String(web.fps), "-crf", "23", "-maxrate", `${web.rate}k`, "-bufsize", `${web.rate * 2}k`] : [])];
}

function startStream({ ffmpeg, url, transcode, profile, hd, onMessage }) {
  const args = [...(transcode ? ["-hwaccel", "auto"] : []), ...inputArgs(url), "-an",
    ...(transcode ? transcodeArgs({ hd, profile }) : ["-c:v", "copy"]),
    "-f", "mp4", "-movflags", "frag_keyframe+empty_moov+default_base_moof",
    "-frag_duration", "500000", "pipe:1"];
  const proc = spawn(ffmpeg, args, { windowsHide: true });
  let head = Buffer.alloc(0);
  let ready = false;
  let stopped = false;
  let err = "";
  proc.stdout.on("data", (chunk) => {
    if (stopped) return;
    if (ready) return onMessage({ type: "data", chunk });
    head = Buffer.concat([head, chunk]);
    const mime = detectMime(head);
    if (mime) {
      ready = true;
      onMessage({ type: "init", mime, chunk: head });
    }
  });
  proc.stderr.on("data", (d) => (err = (err + d).slice(-2000)));
  proc.on("error", () => !stopped && onMessage({ type: "error", message: "FFmpeg start nahi hua" }));
  proc.on("close", () => !stopped && onMessage({ type: "error", message: explain(err) }));
  return () => {
    stopped = true;
    proc.kill("SIGKILL");
  };
}

// Internet viewers: the big view is always re-encoded to fit the mill's upload speed. Small tiles are
// sent as they are while the link is good, unless the browser could not play them (for example H.265).
function startWebStream(options, start = startStream) {
  const profile = LEVELS[options.quality === "main" ? "main" : "sub"][options.level || 0];
  const convert = { ...options, transcode: true, profile: profile || "grid" };
  if (profile || options.transcode) return start(convert);
  let stop = () => {};
  const forward = (msg) => {
    if (msg.type === "init" && !msg.mime.includes("avc1")) {
      stop();
      stop = start(convert);
      return;
    }
    options.onMessage(msg);
  };
  stop = start({ ...options, onMessage: forward });
  return () => stop();
}

module.exports = { startStream, startWebStream, detectMime };
