import { useState } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { BrandSelect, Field } from "./fields";

export default function CameraForm({ camera, onClose, act }) {
  const isEdit = !!camera.id;
  const [form, setForm] = useState({
    id: camera.id, name: camera.name || "", zone: camera.zone || "", brand: camera.brand || "hikvision",
    host: camera.host || "", port: camera.port || 554, channel: camera.channel || 1,
    username: camera.username ?? "admin", password: "", mainUrl: "", subUrl: "",
  });
  const [testing, setTesting] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const manual = form.brand === "manual";

  const save = async (e) => {
    e.preventDefault();
    if (await act(() => api.saveCamera(form), "Camera save ho gaya")) onClose();
  };
  const test = async () => {
    setTesting(true);
    await act(() => api.testCamera(form), "Camera chal raha hai");
    setTesting(false);
  };

  return (
    <form onSubmit={save} className="grid grid-cols-2 gap-3 pt-2">
      <Field label="Camera ka naam" id="camera-name-input" value={form.name} onChange={set("name")} placeholder="Main Gate" />
      <Field label="Area / section" id="camera-zone-input" value={form.zone} onChange={set("zone")} placeholder="Godown" />
      <BrandSelect value={form.brand} onChange={set("brand")} testId="camera-brand-select" />
      {manual ? (
        <>
          <div />
          <Field className="col-span-2" label="RTSP link" id="camera-main-url-input" value={form.mainUrl} onChange={set("mainUrl")}
            placeholder={camera.mainUrlMasked || "rtsp://admin:password@192.168.1.64:554/stream1"} required={!camera.mainUrlMasked} />
          <Field className="col-span-2" label="Chhoti (sub) stream link - optional" id="camera-sub-url-input" value={form.subUrl}
            onChange={set("subUrl")} placeholder={camera.subUrlMasked || "Grid mein halki chalti hai"} />
        </>
      ) : (
        <>
          <Field label="IP address" id="camera-host-input" value={form.host} onChange={set("host")} placeholder="192.168.1.64" required />
          <Field label="RTSP port" id="camera-port-input" type="number" value={form.port} onChange={set("port")} />
          <Field label="Channel (DVR/NVR ho to)" id="camera-channel-input" type="number" min="1" value={form.channel} onChange={set("channel")} />
          <Field label="Username" id="camera-username-input" value={form.username} onChange={set("username")} />
          <Field label="Camera password" id="camera-password-input" type="password" value={form.password} onChange={set("password")}
            placeholder={isEdit && camera.hasPassword ? "Purana hi rahega" : ""} />
        </>
      )}
      <div className="col-span-2 flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" disabled={testing} onClick={test} data-testid="camera-test-button">
          {testing ? "Jaanch ho rahi hai..." : "Test karein"}
        </Button>
        <Button type="submit" data-testid="camera-save-button">Save karein</Button>
      </div>
    </form>
  );
}
