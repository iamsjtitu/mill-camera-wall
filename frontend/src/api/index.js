import { demoApi } from "./demo";

// window.nvr is provided by the Electron preload; a plain browser gets the demo.
export const api = window.nvr || demoApi;
