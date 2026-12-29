import { quality as picture } from "@/components/nvr/quality";

// Used when the page is served by the mill computer over the internet (view only).
const offline = "Mill computer se connection nahi ho raha";

async function request(url, options) {
  // old TV browsers do not send cookies with fetch unless asked
  const res = await fetch(url, { credentials: "same-origin", ...options }).catch(() => { throw new Error(offline); });
  const body = await res.json().catch(() => ({}));
  if (res.ok) return body;
  if (res.status === 401 && url === "/api/state") window.location.reload();
  throw new Error(body.error || offline);
}

const post = (url, data) => request(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });

function startStream(camId, { quality, transcode }, onMessage) {
  const level = String(picture.get().level);
  const query = new URLSearchParams({ cam: camId, q: quality, transcode: transcode ? "1" : "0", level });
  const ws = new WebSocket(`${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/ws/stream?${query}`);
  ws.binaryType = "arraybuffer";
  let mime = "";
  let closed = false;
  let failed = false;
  ws.onmessage = ({ data }) => {
    if (typeof data === "string") {
      const msg = JSON.parse(data);
      if (msg.type === "init") mime = msg.mime;
      else {
        failed = true;
        onMessage(msg);
      }
      return;
    }
    onMessage(mime ? { type: "init", mime, chunk: data } : { type: "data", chunk: data });
    mime = "";
  };
  ws.onclose = () => {
    if (closed || failed) return;
    // the mill computer drops a viewer that cannot keep up
    picture.stall();
    onMessage({ type: "error", message: offline });
  };
  return () => {
    closed = true;
    ws.close();
  };
}

export const remoteApi = {
  isDemo: false,
  isRemote: true,
  status: async () => {
    const { loggedIn } = await request("/api/session");
    return { unlocked: false, viewOnly: loggedIn, hasPassword: true };
  },
  unlock: (password) => post("/api/login", { password }),
  lock: () => post("/api/logout", {}),
  getState: () => request("/api/state"),
  startStream,
  updateStatus: async () => ({ status: "unsupported", version: (await request("/api/session")).version }),
  onUpdate: () => () => {},
};
