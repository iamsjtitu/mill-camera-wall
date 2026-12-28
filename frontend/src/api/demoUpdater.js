// Browser-only simulation of the desktop updater.
let state = { status: "available", version: "1.0.0", newVersion: "1.0.1", percent: 0, message: "" };
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
};

export const demoUpdater = {
  updateStatus: async () => state,
  checkUpdate: async () => {
    if (state.status === "idle") set({ status: "latest" });
    return state;
  },
  installUpdate: async () => {
    if (state.status !== "available") return;
    set({ status: "downloading", percent: 0 });
    const timer = setInterval(() => {
      const percent = Math.min(100, state.percent + 5);
      set({ percent });
      if (percent < 100) return;
      clearInterval(timer);
      set({ status: "installing" });
      setTimeout(() => set({ status: "latest", version: state.newVersion, newVersion: "" }), 2000);
    }, 200);
  },
  onUpdate: (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
