const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { inputArgs, explain, runOnce } = require("./ffmpeg");

const FILE_NAME = /^(.+)_(\d{4}-\d\d-\d\d)-(\d\d)-(\d\d)-(\d\d)\.(mp4|jpg)$/;
const MAX_CLIP_MS = 30 * 60 * 1000;
const MIN_BYTES = 4096;

const safeName = (name) => name.replace(/[^\p{L}\p{M}\p{N} ()_-]/gu, "_");

// Builds an unused "<camera>_<date-time>.<ext>" path, same naming for photos and clips.
function mediaPath(dir, name, ext) {
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toLocaleString("sv").replace(/[: ]/g, "-");
  for (let n = 1; ; n += 1) {
    const file = path.join(dir, `${safeName(name)}${n > 1 ? ` (${n})` : ""}_${stamp}.${ext}`);
    if (!fs.existsSync(file)) return file;
  }
}

// Rewrites the crash-safe recording as a normal MP4 that other players and phones accept.
async function finalize(ffmpeg, file) {
  const tmp = `${file}.tmp.mp4`;
  try {
    await runOnce(ffmpeg, file, ["-map", "0", "-c", "copy", "-movflags", "+faststart", "-y", tmp], 120000);
    fs.renameSync(tmp, file);
  } catch {
    fs.rmSync(tmp, { force: true });
  }
}

function createClips({ ffmpeg, getFolder, onDone, maxMs = MAX_CLIP_MS }) {
  const jobs = new Map();

  async function complete(id, job, err) {
    const size = fs.existsSync(job.file) ? fs.statSync(job.file).size : 0;
    let result;
    if (size < MIN_BYTES) {
      fs.rmSync(job.file, { force: true });
      result = { error: job.stopping ? "Clip bahut chhoti thi, save nahi hui. Kuch second baad rokein." : explain(err) };
    } else {
      await finalize(ffmpeg, job.file);
      result = { file: job.file, warning: job.stopping ? "" : "Camera ki stream ruk gayi thi" };
    }
    jobs.delete(id);
    onDone({ camId: id, ...result });
  }

  function start(id, name, url) {
    if (jobs.has(id)) return;
    const file = mediaPath(path.join(getFolder(), "Clips"), name, "mp4");
    const proc = spawn(ffmpeg, [...inputArgs(url), "-map", "0:v:0", "-map", "0:a:0?", "-c:v", "copy",
      "-c:a", "aac", "-movflags", "+frag_keyframe+empty_moov", file], { windowsHide: true });
    const job = { proc, file, startedAt: Date.now(), stopping: false };
    let err = "";
    jobs.set(id, job);
    proc.stdin.on("error", () => {});
    proc.stderr.on("data", (d) => (err = (err + d).slice(-2000)));
    proc.on("error", () => (err = "FFmpeg start nahi hua"));
    const limit = setTimeout(() => stop(id), maxMs);
    job.done = new Promise((resolve) => proc.on("close", () => {
      clearTimeout(limit);
      clearTimeout(job.killer);
      resolve(complete(id, job, err));
    }));
  }

  function stop(id) {
    const job = jobs.get(id);
    if (!job) return Promise.resolve();
    if (!job.stopping) {
      job.stopping = true;
      job.proc.stdin.write("q");
      job.killer = setTimeout(() => job.proc.kill("SIGKILL"), 3000);
    }
    return job.done;
  }

  return {
    start,
    stop,
    stopAll: () => Promise.all([...jobs.keys()].map(stop)),
    count: () => jobs.size,
    since: (id) => jobs.get(id)?.startedAt || 0,
    activeFiles: () => new Set([...jobs.values()].map((j) => j.file)),
  };
}

// Lists saved "<camera>_<date-time>" files of one type, newest first.
function listMedia(folder, sub, ext, skip = new Set()) {
  const dir = path.join(folder, sub);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).flatMap((fileName) => {
    const m = FILE_NAME.exec(fileName);
    const file = path.join(dir, fileName);
    if (!m || m[6] !== ext || skip.has(file)) return [];
    const [, label, date, h, min, s] = m;
    const name = label.replace(/ \(\d+\)$/, "");
    const zoom = ext === "jpg" && name.endsWith(" zoom");
    const camName = zoom ? name.slice(0, -5) : name;
    return [{ camName, zoom, file, date, start: `${date} ${h}:${min}:${s}`, size: fs.statSync(file).size }];
  }).sort((a, b) => b.start.localeCompare(a.start));
}

module.exports = { createClips, listMedia, mediaPath };
