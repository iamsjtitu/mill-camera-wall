import { toast } from "sonner";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { useUpdate } from "./useUpdate";

const TEXT = {
  idle: "",
  checking: "Check ho raha hai...",
  latest: "Aapke paas sabse naya version hai",
  downloading: "Update download ho raha hai",
  installing: "Update install ho raha hai",
  unsupported: "Is copy mein auto update nahi hai. Auto update ke liye Setup file se install karein.",
};

export default function VersionPanel() {
  const update = useUpdate();
  if (!update) return null;
  const { status, version, newVersion, message } = update;
  const text = status === "available" ? `Naya version v${newVersion} available hai` : status === "error" ? message : TEXT[status];
  const check = () => api.checkUpdate().catch((e) => toast.error(e.message));

  return (
    <div className="mt-10 max-w-4xl space-y-2 border bg-card p-4">
      <h3 className="font-semibold">Software version</h3>
      <p className="font-mono text-sm" data-testid="settings-version">v{version}</p>
      {text && <p className="text-xs text-muted-foreground" data-testid="settings-update-status">{text}</p>}
      {status !== "unsupported" && (
        <Button size="sm" variant="outline" disabled={["checking", "downloading", "installing"].includes(status)}
          onClick={check} data-testid="check-update-button">Update check karein</Button>
      )}
    </div>
  );
}
