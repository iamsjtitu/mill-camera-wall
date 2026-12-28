import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import DeviceList from "./DeviceList";
import { addedText, BRANDS, BrandSelect, Field } from "./fields";

export default function DiscoveryDialog({ cameras, onClose, act }) {
  const [devices, setDevices] = useState(null);
  const [picked, setPicked] = useState([]);
  const [login, setLogin] = useState({ brand: "auto", username: "admin", password: "" });
  const [dvr, setDvr] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setLogin((f) => ({ ...f, [key]: value }));
  const added = new Set(dvr ? [] : cameras.map((c) => c.host));

  const scan = useCallback(() => {
    setDevices(null);
    setPicked([]);
    api.scan().then(setDevices).catch((e) => { toast.error(e.message); setDevices([]); });
  }, []);
  useEffect(scan, [scan]);

  const addDvrs = async (list) => {
    const total = { added: 0, updated: 0 };
    for (const d of list) {
      const r = await api.addNvr({ ...d, prefix: d.name });
      total.added += r.added;
      total.updated += r.updated || 0;
    }
    return total;
  };

  const add = async () => {
    const list = devices.filter((d) => picked.includes(d.ip))
      .map((d) => ({ ...login, brand: d.brand || login.brand, host: d.ip, port: 554, channel: 1, name: d.name || `Camera ${d.ip}` }));
    setBusy(true);
    const ok = await act(() => (dvr ? addDvrs(list) : api.addCameras(list)), addedText);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto" data-testid="discovery-dialog">
        <DialogHeader>
          <DialogTitle>Network par camera khojein</DialogTitle>
          <DialogDescription>Camera chunein, unka username aur password dalein, aur jodein.</DialogDescription>
        </DialogHeader>
        <DeviceList devices={devices} added={added} picked={picked} onPick={setPicked} />
        <div className="grid grid-cols-3 gap-3">
          <BrandSelect value={login.brand} onChange={set("brand")} testId="scan-brand-select" brands={BRANDS.filter(([k]) => k !== "manual")} />
          <Field label="Username" id="scan-username-input" value={login.username} onChange={set("username")} />
          <Field label="Password" id="scan-password-input" type="password" value={login.password} onChange={set("password")} />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={dvr} data-testid="scan-dvr-checkbox"
            onChange={(e) => { setDvr(e.target.checked); setPicked([]); }} />
          Ye DVR/NVR hai - iske saare camera ek saath jodein
        </label>
        <div className="flex justify-between">
          <Button variant="outline" onClick={scan} disabled={!devices || busy} data-testid="rescan-button">Dobara khojein</Button>
          <Button onClick={add} disabled={!picked.length || busy} data-testid="scan-add-button">
            {busy ? "Jud rahe hain..." : dvr ? "Saare camera jodein" : `${picked.length} camera jodein / update karein`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
