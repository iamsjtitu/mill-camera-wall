import { useEffect, useState } from "react";
import { Cctv, Lock, Plus, Radar } from "lucide-react";
import { Button } from "@/components/ui/button";

const TABS = [["live", "Live"], ["photos", "Photos"], ["recordings", "Clips"], ["settings", "Settings"]];

function Clock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return <span className="hidden font-mono text-xs text-muted-foreground xl:block">{now.toLocaleString("en-IN")}</span>;
}

export default function TopBar({ settings, cameras, view, onView, onAdd, onScan, onLock }) {
  const recording = cameras.filter((c) => c.recordingSince).length;
  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b bg-card px-4">
      <Cctv className="h-5 w-5 text-primary" />
      <h1 className="max-w-[220px] truncate text-base font-bold" data-testid="mill-name">{settings.millName}</h1>
      <nav className="flex gap-1">
        {TABS.map(([key, label]) => (
          <Button key={key} size="sm" variant={view === key ? "secondary" : "ghost"}
            onClick={() => onView(key)} data-testid={`${key}-tab-button`}>{label}</Button>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-3">
        {recording > 0 && (
          <span className="flex items-center gap-2 font-mono text-xs text-red-400" data-testid="recording-count">
            <span className="rec-dot h-2 w-2 rounded-full bg-red-500" /> REC {recording}
          </span>
        )}
        <Clock />
        <Button size="sm" variant="outline" onClick={onScan} data-testid="network-scan-trigger">
          <Radar className="mr-2 h-4 w-4" /> Network khojein
        </Button>
        <Button size="sm" onClick={onAdd} data-testid="add-camera-trigger">
          <Plus className="mr-2 h-4 w-4" /> Camera jodein
        </Button>
        <Button size="icon" variant="ghost" onClick={onLock} title="Lock karein" data-testid="app-lock-button">
          <Lock className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
