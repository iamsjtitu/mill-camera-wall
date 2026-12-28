import { useState } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Field } from "./fields";
import PasswordForm from "./PasswordForm";
import VersionPanel from "./VersionPanel";
import RemotePanel from "./RemotePanel";

export default function SettingsView({ settings, act }) {
  const [millName, setMillName] = useState(settings.millName);

  const save = (e) => {
    e.preventDefault();
    act(() => api.saveSettings({ millName }), "Settings save ho gayi");
  };

  return (
    <div className="h-full overflow-y-auto p-8" data-testid="settings-view">
      <h2 className="mb-6 text-2xl font-bold">Settings</h2>
      <div className="grid max-w-4xl gap-10 lg:grid-cols-2">
        <form onSubmit={save} className="space-y-4">
          <Field label="Mill ka naam" id="settings-mill-name-input" value={millName} onChange={setMillName} />
          <div className="border bg-card p-3">
            <p className="text-xs text-muted-foreground">Photo aur clip ka folder</p>
            <p className="break-all font-mono text-xs" data-testid="settings-folder">{settings.folder}</p>
            <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => act(api.pickFolder)} data-testid="settings-pick-folder-button">Folder badlein</Button>
          </div>
          <Button type="submit" data-testid="settings-save-button">Save karein</Button>
        </form>
        <div className="space-y-8">
          <label className="flex items-start gap-3 border bg-card p-4">
            <input type="checkbox" className="mt-1" checked={!!settings.autoStart} data-testid="settings-auto-start-checkbox"
              onChange={(e) => act(() => api.saveSettings({ autoStart: e.target.checked }), "Settings save ho gayi")} />
            <span className="text-sm">
              Computer chalu hote hi software khule aur camera screen dikhe
              <span className="block text-xs text-muted-foreground">Tab bina password sirf camera dekh sakte hain. Photo, clip aur settings ke liye password lagega.</span>
            </span>
          </label>
          <label className="flex items-start gap-3 border bg-card p-4">
            <input type="checkbox" className="mt-1" checked={settings.trayLock !== false} data-testid="settings-tray-lock-checkbox"
              onChange={(e) => act(() => api.saveSettings({ trayLock: e.target.checked }), "Settings save ho gayi")} />
            <span className="text-sm">
              Tray se dobara kholne par password maangein
              <span className="block text-xs text-muted-foreground">Cross (X) dabate hi software lock ho jata hai. Clip aur internet link chalte rehte hain.</span>
            </span>
          </label>
          <PasswordForm act={act} />
        </div>
      </div>
      <RemotePanel act={act} />
      <VersionPanel />
    </div>
  );
}
