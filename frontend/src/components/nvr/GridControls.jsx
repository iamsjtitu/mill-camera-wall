import { Camera, ChevronLeft, ChevronRight, Circle, Maximize, Square } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api";
import { Button } from "@/components/ui/button";

const LAYOUTS = [1, 4, 9, 16, 25, 36];

async function snapshotAll(cameras) {
  const id = toast.loading(`${cameras.length} camera ke photo le rahe hain...`);
  let ok = 0;
  let error = "";
  for (const cam of cameras) {
    try {
      await api.snapshot(cam.id);
      ok += 1;
    } catch (e) {
      error = e.message;
    }
  }
  if (ok) toast.success(`${ok}/${cameras.length} photo save ho gaye`, { id });
  else toast.error(error, { id });
}

const toggleFullscreen = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();

export default function GridControls({ layout, page, pages, cameras, shown, focused, onPage, onLayout, onBack, act }) {
  const allRecording = cameras.every((c) => c.record);
  return (
    <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t bg-card px-3 py-2">
      {focused && <Button size="sm" variant="secondary" onClick={onBack} data-testid="back-to-grid-button">Grid par wapas (Esc)</Button>}
      {LAYOUTS.map((n) => (
        <Button key={n} size="sm" variant={!focused && layout === n ? "default" : "outline"} className="h-8 w-9 font-mono"
          onClick={() => onLayout(n)} data-testid={`layout-grid-${n}`}>{n}</Button>
      ))}
      <div className="flex items-center gap-1">
        <Button size="icon" variant="ghost" disabled={focused || page === 0} onClick={() => onPage(page - 1)} data-testid="page-prev-button">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="font-mono text-xs" data-testid="page-indicator">Page {page + 1}/{pages}</span>
        <Button size="icon" variant="ghost" disabled={focused || page >= pages - 1} onClick={() => onPage(page + 1)} data-testid="page-next-button">
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="ml-auto flex gap-2">
        <Button size="sm" variant="outline" onClick={() => snapshotAll(shown)} data-testid="bulk-snapshot-all-button">
          <Camera className="mr-2 h-4 w-4" /> Screen ke photo
        </Button>
        <Button size="sm" variant={allRecording ? "destructive" : "outline"} data-testid="record-all-button"
          onClick={() => act(() => api.setRecording("all", !allRecording), allRecording ? "Sab recording band" : "Sab camera record ho rahe hain")}>
          {allRecording ? <Square className="mr-2 h-4 w-4" /> : <Circle className="mr-2 h-4 w-4 fill-red-500 text-red-500" />}
          {allRecording ? "Sab recording rokein" : "Sab record karein"}
        </Button>
        <Button size="icon" variant="ghost" onClick={toggleFullscreen} title="Full screen" data-testid="fullscreen-button">
          <Maximize className="h-4 w-4" />
        </Button>
      </div>
    </footer>
  );
}
