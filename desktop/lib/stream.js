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

const TRANSCODE = ["-c:v", "libx264", "-preset", "ultrafast", "-tune", "zerolatency",
  "-pix_fmt", "yuv420p", "-g", "25", "-vf", "scale='min(1280,iw)':-2"];

// keeps converted internet streams small enough for the mill's upload speed
const WEB_LIMIT = ["-maxrate", "1500k", "-bufsize", "3000k"];

function startStream({ ffmpeg, url, transcode, web, onMessage }) {
  const args = [...inputArgs(url), "-an", ...(transcode ? [...TRANSCODE, ...(web ? WEB_LIMIT : [])] : ["-c:v", "copy"]),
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

// Many browsers cannot play H.265, so those cameras are converted to H.264 before sending.
function startWebStream(options, start = startStream) {
  let stop = () => {};
  const forward = (msg) => {
    if (msg.type === "init" && !msg.mime.includes("avc1")) {
      stop();
      stop = start({ ...options, web: true, transcode: true });
      return;
    }
    options.onMessage(msg);
  };
  stop = start({ ...options, web: true, onMessage: options.transcode ? options.onMessage : forward });
  return () => stop();
}

module.exports = { startStream, startWebStream, detectMime };
