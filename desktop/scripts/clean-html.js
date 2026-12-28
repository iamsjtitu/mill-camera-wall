// Removes the web preview's third-party scripts and fonts so the desktop app stays offline.
const fs = require("fs");

const file = process.argv[2];
const csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: file:; media-src 'self' blob: file:";
const html = fs.readFileSync(file, "utf8")
  .replace(/<script\b(?![^>]*src="\.\/static\/)[^>]*>[\s\S]*?<\/script>/g, "")
  .replace(/<link[^>]*fonts\.(googleapis|gstatic)[^>]*>/g, "")
  .replace("<head>", `<head><meta http-equiv="Content-Security-Policy" content="${csp}">`);
fs.writeFileSync(file, html);
