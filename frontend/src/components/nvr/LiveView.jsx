import { useEffect, useState } from "react";
import { Cctv } from "lucide-react";
import { Button } from "@/components/ui/button";
import CameraTile from "./CameraTile";
import GridControls from "./GridControls";

const savedLayout = () => Number(localStorage.getItem("layout")) || 16;

export default function LiveView({ cameras, focusId, onFocus, onAdd, onScan, act }) {
  const [layout, setLayout] = useState(savedLayout);
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(cameras.length / layout));
  const current = Math.min(page, pages - 1);
  const focused = cameras.find((c) => c.id === focusId);
  const shown = focused ? [focused] : cameras.slice(current * layout, (current + 1) * layout);
  const columns = focused ? 1 : Math.sqrt(layout);

  useEffect(() => localStorage.setItem("layout", String(layout)), [layout]);

  // Escape closes the big view; capture phase so an open dialog keeps the key for itself.
  useEffect(() => {
    if (!focusId) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape" && !document.querySelector('[role="dialog"], [role="alertdialog"]')) onFocus(null);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [focusId, onFocus]);

  if (!cameras.length) {
    return (
      <div className="flex h-full flex-col items-start justify-center gap-4 px-6 sm:px-20" data-testid="empty-state">
        <Cctv className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-3xl font-bold">Abhi koi camera nahi hai</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Network par camera khojein, ya IP address se khud jodein. DVR/NVR ke saare channel ek saath bhi jud jaate hain.
        </p>
        <div className="flex gap-3">
          <Button onClick={onScan} data-testid="empty-scan-button">Network khojein</Button>
          <Button variant="outline" onClick={onAdd} data-testid="empty-add-button">Camera jodein</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 p-1">
        <div className="tile-grid" data-testid="camera-grid"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${columns}, minmax(0, 1fr))` }}>
          {shown.map((cam) => (
            <CameraTile key={`${cam.id}-${cam.rev}`} camera={cam} single={columns === 1} focused={!!focused}
              compact={columns >= 5} onToggleFocus={() => onFocus(focused ? null : cam.id)} act={act} />
          ))}
        </div>
      </div>
      <GridControls layout={layout} page={current} pages={pages} cameras={cameras} act={act} focused={!!focused}
        shown={shown} onPage={setPage} onLayout={(n) => { setLayout(n); setPage(0); onFocus(null); }} onBack={() => onFocus(null)} />
    </div>
  );
}
