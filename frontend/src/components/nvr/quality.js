// Picture level for internet viewing: 0 = clear, 1 = light, 2 = lightest.
const WINDOW_MS = 30000;
const SETTLE_MS = 8000;
const CALM_MS = 120000;
const MAX_CALM_MS = 960000;
const STALL_LIMIT = 3;
const LOWEST = 2;

export function createQuality({ storage, now = Date.now }) {
  const listeners = new Set();
  let mode = storage.getItem("qualityMode") || (storage.getItem("slowNet") === "1" ? "low" : "auto");
  let auto = 0;
  let stalls = [];
  let changedAt = now();
  let raisedAt = 0;
  let calm = CALM_MS;
  let state;

  const publish = () => {
    state = { mode, level: mode === "high" ? 0 : mode === "low" ? 1 : auto };
    listeners.forEach((l) => l());
  };
  const move = (level) => {
    auto = level;
    stalls = [];
    changedAt = now();
    publish();
  };
  publish();

  return {
    get: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setMode(next) {
      mode = next;
      storage.setItem("qualityMode", next);
      calm = CALM_MS;
      raisedAt = 0;
      move(0);
    },
    // called each time a live video runs out of data
    stall() {
      const t = now();
      if (mode !== "auto" || t - changedAt < SETTLE_MS) return;
      stalls = [...stalls.filter((s) => t - s < WINDOW_MS), t];
      if (stalls.length < STALL_LIMIT || auto >= LOWEST) return;
      // a step up that fails quickly is retried less and less often
      if (raisedAt && t - raisedAt < 60000) calm = Math.min(calm * 2, MAX_CALM_MS);
      move(auto + 1);
    },
    // after a long smooth spell, try one step better
    tick() {
      const t = now();
      if (mode !== "auto" || auto === 0) return;
      if (t - Math.max(changedAt, stalls[stalls.length - 1] || 0) < calm) return;
      raisedAt = t;
      move(auto - 1);
    },
  };
}

export const quality = createQuality({ storage: window.localStorage });
