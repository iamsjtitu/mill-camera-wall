const { spawn } = require("child_process");

const inputArgs = (url) => [
  "-hide_banner", "-loglevel", "error",
  ...(/^rtsps?:/i.test(url) ? ["-rtsp_transport", "tcp", "-timeout", "10000000"] : []),
  "-i", url,
];

function explain(stderr) {
  if (/401 unauthorized|unauthorized|returned 401/i.test(stderr)) return "Username ya password galat hai";
  if (/404 not found|returned 404|454 session|stream not found/i.test(stderr)) return "Stream nahi mili - brand ya channel check karein";
  if (/timed out|refused|unreachable|no route|error number -(110|111|113|138)|error opening input/i.test(stderr)) {
    return "Camera se connection nahi ho raha - IP aur network check karein";
  }
  return "Camera ki stream band ho gayi";
}

// Runs ffmpeg once and resolves when it exits cleanly.
function runOnce(ffmpeg, url, outputArgs, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpeg, [...inputArgs(url), ...outputArgs], { windowsHide: true });
    let err = "";
    const timer = setTimeout(() => proc.kill("SIGKILL"), timeoutMs);
    proc.stderr.on("data", (d) => (err = (err + d).slice(-2000)));
    proc.on("error", reject);
    proc.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(explain(err || "timed out")));
    });
  });
}

module.exports = { inputArgs, explain, runOnce };
