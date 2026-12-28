import { Download } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useUpdate } from "./useUpdate";

export default function UpdateBanner() {
  const update = useUpdate();
  if (!update) return null;
  const { status, version, newVersion, percent, message } = update;
  const working = status === "downloading" || status === "installing";
  if (!working && !(newVersion && ["available", "error", "checking"].includes(status))) return null;
  const install = () => api.installUpdate().catch((e) => toast.error(e.message));

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-primary/40 bg-sky-950 px-4 py-2 text-sm" data-testid="update-banner">
      <Download className="h-4 w-4 text-primary" />
      {working ? (
        <>
          <span data-testid="update-progress-label">
            {status === "installing" ? "Install ho raha hai, software apne aap dobara khulega" : `v${newVersion} download ho raha hai`}
          </span>
          <Progress value={percent} className="h-2 min-w-[160px] flex-1" data-testid="update-progress-bar" />
          <span className="w-12 text-right font-mono" data-testid="update-percent">{percent}%</span>
        </>
      ) : (
        <>
          <span data-testid="update-available-text">
            Naya update available: <b>v{newVersion}</b> (aapka v{version})
          </span>
          {status === "error" && <span className="text-amber-400" data-testid="update-error">{message}</span>}
          <Button size="sm" className="ml-auto" onClick={install} data-testid="update-now-button">Update now</Button>
        </>
      )}
    </div>
  );
}
