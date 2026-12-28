const crypto = require("crypto");

const WINDOW_MS = 15 * 60 * 1000;
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const PER_IP = 5;
const GLOBAL = 50;

// Login sessions and wrong-password limits for internet viewers.
function createSessions(now = () => Date.now()) {
  const sessions = new Map();
  let fails = new Map();
  let total = 0;
  let windowStart = now();

  const roll = () => {
    if (now() - windowStart < WINDOW_MS) return;
    fails = new Map();
    total = 0;
    windowStart = now();
  };

  return {
    // Counts the attempt before the password is checked, so parallel guesses cannot slip through.
    attempt(ip) {
      roll();
      const count = fails.get(ip) || 0;
      if (count >= PER_IP || total >= GLOBAL) return false;
      fails.set(ip, count + 1);
      total += 1;
      return true;
    },
    create(ip) {
      total -= fails.get(ip) || 0;
      fails.delete(ip);
      const token = crypto.randomBytes(32).toString("hex");
      sessions.set(token, now() + SESSION_MS);
      return { token, maxAge: SESSION_MS / 1000 };
    },
    valid: (token) => !!token && (sessions.get(token) || 0) > now(),
    remove: (token) => sessions.delete(token),
    clear: () => sessions.clear(),
  };
}

module.exports = { createSessions };
