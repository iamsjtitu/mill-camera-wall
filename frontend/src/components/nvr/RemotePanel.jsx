import { useEffect, useState } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Field } from "./fields";
import RemoteHelp from "./RemoteHelp";

const STATE = {
  off: ["Band", "text-muted-foreground"],
  connecting: ["Jud raha hai...", "text-amber-400"],
  connected: ["Chalu - internet se khul sakta hai", "text-emerald-400"],
  error: ["Dikkat", "text-red-400"],
};

export default function RemotePanel({ act }) {
  const [status, setStatus] = useState(null);
  const [form, setForm] = useState({ hostname: "", token: "", password: "" });
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    api.remoteStatus().then((s) => { setStatus(s); setForm((f) => ({ ...f, hostname: s.hostname })); }).catch(() => {});
    const timer = setInterval(() => api.remoteStatus().then(setStatus).catch(() => {}), 3000);
    return () => clearInterval(timer);
  }, []);
  if (!status) return null;

  const save = async (enabled) => {
    const done = enabled ? "Internet access chalu kar diya" : "Internet access band kar diya";
    if (await act(async () => setStatus(await api.saveRemote({ ...form, enabled })), done)) {
      setForm((f) => ({ ...f, token: "", password: "" }));
    }
  };
  const [label, color] = STATE[status.state];

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(true); }} className="mt-10 max-w-4xl space-y-4 border bg-card p-4" data-testid="remote-panel">
      <h3 className="font-semibold">Internet se dekhein (Cloudflare Tunnel)</h3>
      <p className={`text-sm ${color}`} data-testid="remote-status">{label}{status.message && `: ${status.message}`}</p>
      {status.enabled && (
        <p className="break-all font-mono text-sm" data-testid="remote-link">https://{status.hostname}</p>
      )}
      <RemoteHelp port={status.port} />
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Aapka link (domain)" id="remote-hostname-input" value={form.hostname} onChange={set("hostname")} placeholder="camera.aapkadomain.com" required />
        <Field label="Tunnel token" id="remote-token-input" type="password" value={form.token} onChange={set("token")}
          placeholder={status.hasToken ? "Purana hi rahega" : "eyJ..."} required={!status.hasToken} />
        <Field label="Software ka password" id="remote-password-input" type="password" value={form.password} onChange={set("password")} required />
      </div>
      <div className="flex gap-2">
        <Button type="submit" data-testid="remote-enable-button">{status.enabled ? "Save karein" : "Chalu karein"}</Button>
        {status.enabled && (
          <Button type="button" variant="outline" onClick={() => save(false)} data-testid="remote-disable-button">Band karein</Button>
        )}
      </div>
    </form>
  );
}
