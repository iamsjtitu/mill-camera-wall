// Old smart TV browsers lack globalThis; this must run before the app bundle.
if (typeof globalThis === "undefined") window.globalThis = window;
