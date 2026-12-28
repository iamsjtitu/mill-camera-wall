const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { inputArgs, explain } = require("./ffmpeg");

const FILE_NAME = /^(\d{4}-\d\d-\d\d)_(\d\d)-(\d\d)-(\d\d)\.mp4$/;
const MIN_FREE_BYTES = 2 * 1024 ** 3;

function createRecorder({ ffmpeg, getFolder, getUrl, segmentSeconds = 600 }) {
  const jobs = new Map();

  function run(id, job) {
    let err = "";
    try {
      const dir = path.join(getFolder(), id);
      fs.mkdirSync(dir, { recursive: true });
      const out = path.join(dir.replace(/%/g, "%%"), "%Y-%m-%d_%H-%M-%S.mp4");
      job.proc = spawn(ffmpeg, [...inputArgs(getUrl(id)), "-map", "0:v:0", "-map", "0:a:0?",
        "-c:v", "copy", "-c:a", "aac", "-f", "segment", "-segment_time", String(segmentSeconds),
        "-segment_format", "mp4", "-segment_format_options", "movflags=+frag_keyframe+empty_moov",
        "-reset_timestamps", "1", "-strftime", "1", out], { windowsHide: true });
    } catch (e) {
      job.error = `Recording folder nahi khula (${e.code || e.message})`;
      job.timer = setTimeout(() => run(id, job), 5000);
      return;
    }
    job.startedAt = Date.now();
    job.proc.stdin.on("error", () => {});
    job.proc.stderr.on("data", (d) => (err = (err + d).slice(-2000)));
    job.proc.on("error", () => (err = "FFmpeg start nahi hua"));
    job.proc.on("close", () => {
      if (job.stopped) return;
      job.error = explain(err);
      job.timer = setTimeout(() => run(id, job), 5000);
    });
  }

  function start(id) {
    if (jobs.has(id)) return;
    const job = { stopped: false, error: "" };
    jobs.set(id, job);
    run(id, job);
  }

  // Resolves once ffmpeg has exited.
  function stop(id) {
    const job = jobs.get(id);
    if (!job) return Promise.resolve();
    jobs.delete(id);
    job.stopped = true;
    clearTimeout(job.timer);
    const { proc } = job;
    if (!proc || proc.exitCode !== null || proc.signalCode !== null) return Promise.resolve();
    proc.stdin.write("q");
    const killer = setTimeout(() => proc.kill("SIGKILL"), 3000);
    return new Promise((resolve) => proc.on("close", () => {
      clearTimeout(killer);
      resolve();
    }));
  }

  return {
    start,
    stop,
    stopAll: () => Promise.all([...jobs.keys()].map(stop)),
    count: () => jobs.size,
    error: (id) => {
      const job = jobs.get(id);
      if (!job || !job.error) return "";
      const healthy = job.proc && job.proc.exitCode === null && Date.now() - job.startedAt > 15000;
      return healthy ? "" : job.error;
    },
  };
}

function listRecordings(folder) {
  const result = [];
  let dirs = [];
  try {
    dirs = fs.readdirSync(folder, { withFileTypes: true });
  } catch {
    return result;
  }
  for (const d of dirs.filter((x) => x.isDirectory() && x.name.startsWith("cam-"))) {
    for (const name of fs.readdirSync(path.join(folder, d.name))) {
      const m = FILE_NAME.exec(name);
      if (!m) continue;
      const file = path.join(folder, d.name, name);
      const { size } = fs.statSync(file);
      result.push({ camId: d.name, file, size, date: m[1], start: `${m[1]} ${m[2]}:${m[3]}:${m[4]}` });
    }
  }
  return result.sort((a, b) => b.start.localeCompare(a.start));
}

function freeBytes(folder) {
  try {
    const s = fs.statfsSync(folder);
    return s.bavail * s.bsize;
  } catch {
    return Infinity;
  }
}

// Deletes the oldest recordings once the size limit is crossed or the disk is nearly full.
function cleanup(folder, maxBytes, minFree = MIN_FREE_BYTES) {
  const files = listRecordings(folder);
  let total = files.reduce((sum, f) => sum + f.size, 0);
  let free = freeBytes(folder);
  const seen = new Set();
  const newest = new Set(files.filter((f) => !seen.has(f.camId) && seen.add(f.camId)).map((f) => f.file));
  let removed = 0;
  for (const f of files.reverse()) {
    if (total <= maxBytes && free >= minFree) break;
    if (newest.has(f.file)) continue;
    try {
      fs.unlinkSync(f.file);
    } catch {
      continue;
    }
    total -= f.size;
    free += f.size;
    removed += 1;
  }
  return removed;
}

module.exports = { createRecorder, listRecordings, cleanup };
