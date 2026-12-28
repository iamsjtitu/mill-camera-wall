import { useEffect, useState } from "react";
import { Cctv, Lock } from "lucide-react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import LiveView from "./LiveView";

// Shown after Windows auto start: cameras can be watched, everything else needs the password.
export default function ViewOnly({ onUnlock }) {
  const [data, setData] = useState(null);
  const [focusId, setFocusId] = useState(null);

  useEffect(() => {
    const load = () => api.getState().then(setData).catch(() => {});
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, []);

  const leave = api.isRemote ? () => api.lock().finally(() => window.location.reload()) : onUnlock;

  if (!data) return null;
  return (
    <div className="flex h-full flex-col" data-testid="view-only-screen">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b bg-card px-4">
        <Cctv className="h-5 w-5 text-primary" />
        <h1 className="truncate text-base font-bold">{data.settings.millName}</h1>
        <span className="text-xs text-muted-foreground">Sirf dekhne ke liye</span>
        <Button size="sm" variant="outline" className="ml-auto" onClick={leave} data-testid="view-only-unlock-button">
          <Lock className="mr-2 h-4 w-4" /> {api.isRemote ? "Logout" : "Password dalein"}
        </Button>
      </header>
      <main className="min-h-0 flex-1">
        <LiveView cameras={data.cameras} focusId={focusId} onFocus={setFocusId} readOnly />
      </main>
    </div>
  );
}
