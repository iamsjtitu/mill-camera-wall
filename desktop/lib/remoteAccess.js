const { createRemoteServer } = require("./remote");
const { createTunnel } = require("./tunnel");

const PORT = 8787;
const MIN_PASSWORD = 8;
const HOSTNAME = /^([a-z0-9-]+\.)+[a-z]{2,}$/i;

// Turns the settings form into the web server plus Cloudflare Tunnel.
function createRemoteAccess({ store, server: serverOptions, command, port = PORT }) {
  const server = createRemoteServer(serverOptions);
  const tunnel = createTunnel({ command });
  let serverError = "";

  async function apply() {
    await tunnel.stop();
    await server.close();
    serverError = "";
    const { enabled, token } = store.remote();
    if (!enabled) return;
    try {
      await server.listen(port);
    } catch {
      serverError = `Port ${port} pehle se kisi aur program ke paas hai`;
      return;
    }
    await tunnel.start(token);
  }

  function status() {
    const { enabled, hostname, token } = store.remote();
    const live = serverError ? { state: "error", message: serverError } : tunnel.status();
    return { enabled, hostname, hasToken: !!token, port, ...live };
  }

  async function save({ enabled, hostname, token, password }) {
    const old = store.remote();
    if (!enabled) {
      store.saveRemote({ ...old, enabled: false });
      await apply();
      return status();
    }
    if (!store.checkPassword(password || "")) throw new Error("Software ka password galat hai");
    if (password.length < MIN_PASSWORD) {
      throw new Error("Internet ke liye password kam se kam 8 akshar ka chahiye - pehle 'Password badlein' se badlein");
    }
    const host = String(hostname || "").trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
    if (!HOSTNAME.test(host)) throw new Error("Domain sahi likhein (jaise camera.aapkadomain.com)");
    // people often paste the whole install command; keep only the token inside it
    const found = token ? /eyJ[A-Za-z0-9_+/=-]{40,}/.exec(token)?.[0] : old.token;
    if (!found) throw new Error("Cloudflare tunnel token sahi nahi hai");
    store.saveRemote({ enabled: true, hostname: host, token: found });
    await apply();
    return status();
  }

  return {
    apply,
    save,
    status,
    revokeAll: () => server.revokeAll(),
    stop: () => Promise.all([tunnel.stop(), server.close()]),
  };
}

module.exports = { createRemoteAccess, MIN_PASSWORD };
