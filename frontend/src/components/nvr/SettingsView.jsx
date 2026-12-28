import { useState } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Field } from "./fields";
import PasswordForm from "./PasswordForm";
import VersionPanel from "./VersionPanel";

export default function SettingsView({ settings, act }) {
  const [millName, setMillName] = useState(settings.millName);
  const [maxGB, setMaxGB] = useState(settings.maxGB);

  const save = (e) => {
    e.preventDefault();
    act(() => api.saveSettings({ millName, maxGB: Number(maxGB) }), "Settings save ho gayi");
  };

  return (
    <div className="h-full overflow-y-auto p-8" data-testid="settings-view">
      <h2 className="mb-6 text-2xl font-bold">Settings</h2>
      <div className="grid max-w-4xl gap-10 lg:grid-cols-2">
        <form onSubmit={save} className="space-y-4">
          <Field label="Mill ka naam" id="settings-mill-name-input" value={millName} onChange={setMillName} />
          <Field label="Recording ke liye zyada se zyada jagah (GB)" id="settings-max-gb-input" type="number" min="1" value={maxGB} onChange={setMaxGB} />
          <p className="text-xs text-muted-foreground">Jagah bharne par sabse purani recording apne aap mit jaati hai.</p>
          <div className="border bg-card p-3">
            <p className="text-xs text-muted-foreground">Recording folder</p>
            <p className="break-all font-mono text-xs" data-testid="settings-folder">{settings.folder}</p>
            <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => act(api.pickFolder)} data-testid="settings-pick-folder-button">Folder badlein</Button>
          </div>
          <Button type="submit" data-testid="settings-save-button">Save karein</Button>
        </form>
        <PasswordForm act={act} />
      </div>
      <VersionPanel />
    </div>
  );
}
