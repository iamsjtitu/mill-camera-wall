import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { BRANDS, BrandSelect, Field } from "./fields";

const NVR_BRANDS = BRANDS.filter(([k]) => k !== "manual" && k !== "tapo");
const addedText = (r) => `${r.added} camera jud gaye${r.skipped ? `, ${r.skipped} pehle se the` : ""}`;

export default function NvrForm({ onClose, act }) {
  const [form, setForm] = useState({ prefix: "Camera", brand: "hikvision", host: "", port: 554, username: "admin", password: "", from: 1, to: 16 });
  const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    const { from, to, ...common } = form;
    const count = Number(to) - Number(from) + 1;
    if (manual && !(count >= 1 && count <= 64)) return toast.error("Channel 1 se 64 ke beech sahi range dalein");
    const list = () => Array.from({ length: count }, (_, i) => (
      { ...common, host: common.host.trim(), channel: Number(from) + i, name: `${common.prefix} ${Number(from) + i}` }));
    setBusy(true);
    const ok = await act(() => (manual ? api.addCameras(list()) : api.addNvr(common)), addedText);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-3 pt-2">
      <BrandSelect value={form.brand} onChange={set("brand")} testId="nvr-brand-select" brands={NVR_BRANDS} />
      <Field label="Naam ki shuruaat" id="nvr-prefix-input" value={form.prefix} onChange={set("prefix")} />
      <Field label="DVR/NVR ka IP" id="nvr-host-input" value={form.host} onChange={set("host")} placeholder="192.168.1.100" required />
      <Field label="RTSP port" id="nvr-port-input" type="number" value={form.port} onChange={set("port")} />
      <Field label="Username" id="nvr-username-input" value={form.username} onChange={set("username")} />
      <Field label="Password" id="nvr-password-input" type="password" value={form.password} onChange={set("password")} />
      <label className="col-span-2 flex items-center gap-2 text-xs text-muted-foreground">
        <input type="checkbox" checked={manual} onChange={(e) => setManual(e.target.checked)} data-testid="nvr-manual-range-checkbox" />
        Channel number khud chunne hain
      </label>
      {manual && (
        <>
          <Field label="Channel se" id="nvr-from-input" type="number" min="1" value={form.from} onChange={set("from")} />
          <Field label="Channel tak" id="nvr-to-input" type="number" min="1" value={form.to} onChange={set("to")} />
        </>
      )}
      <div className="col-span-2 flex items-center justify-end gap-3 pt-2">
        {busy && <span className="text-xs text-muted-foreground" data-testid="nvr-progress">Saare channel check ho rahe hain, thoda rukein...</span>}
        <Button type="submit" disabled={busy} data-testid="nvr-add-button">Saare camera ek saath jodein</Button>
      </div>
    </form>
  );
}
