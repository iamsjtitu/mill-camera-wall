import { demoApi } from "./demo";
import { remoteApi } from "./remote";

// window.nvr: Electron. The meta tag is added by the mill computer's web server. Otherwise: demo.
export const api = window.nvr || (document.querySelector('meta[name="millcam-remote"]') ? remoteApi : demoApi);
