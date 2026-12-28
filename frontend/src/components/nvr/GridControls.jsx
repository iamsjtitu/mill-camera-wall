import { Camera, ChevronLeft, ChevronRight, Maximize } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { takePhoto } from "./photo";
import { isTv } from "./isTv";

const LAYOUTS = [1, 4, 9, 16, 25, 36];

async function snapshotAll(cameras) {
  const id = toast.loading(`${cameras.length} camera ke photo le rahe hain...`);
  let ok = 0;
  let error = "";
  for (const cam of cameras) {
    try {
      await takePhoto(cam);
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

export default function GridControls({ layout, page, pages, shown, focused, onPage, onLayout, onBack, readOnly, hd, onHd, slow, onSlow }) {
  return (
    <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t bg-card px-3 py-2">
      {focused && <Button size="sm" variant="secondary" onClick={onBack} data-testid="back-to-grid-button">Grid par wapas (Esc)</Button>}
      {focused && <span className="text-xs text-muted-foreground">← → ya swipe se agla / pichhla camera</span>}
      {isTv && <span className="text-xs text-muted-foreground" data-testid="tv-hint">TV par ek baar mein ek camera: remote ke ← → se badlein</span>}
      {!isTv && LAYOUTS.map((n) => (
        <Button key={n} size="sm" variant={!focused && layout === n ? "default" : "outline"} className="h-8 w-9 font-mono"
          onClick={() => onLayout(n)} data-testid={`layout-grid-${n}`}>{n}</Button>
      ))}
      {api.isRemote && (
        <Button size="sm" variant={slow ? "default" : "outline"} className="h-8" onClick={onSlow} data-testid="slow-net-button"
          title="Chhoti picture, kam data, kam ruk-ruk">{slow ? "Slow internet mode chalu" : "Ruk raha hai? Slow internet mode"}</Button>
      )}
      {!api.isDemo && !api.isRemote && !isTv && !focused && onHd && (
        <Button size="sm" variant={hd ? "default" : "outline"} className="h-8" onClick={onHd} data-testid="hd-toggle-button"
          title="Saaf picture, computer par load zyada">{hd ? "HD chalu" : "HD band"}</Button>
      )}
      <div className="flex items-center gap-1">
        <Button size="icon" variant="ghost" disabled={focused || page === 0} onClick={() => onPage(page - 1)} data-testid="page-prev-button">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="font-mono text-xs" data-testid="page-indicator">Page {page + 1}/{pages}</span>
        <Button size="icon" variant="ghost" disabled={focused || page >= pages - 1} onClick={() => onPage(page + 1)} data-testid="page-next-button">
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="ml-auto flex items-center gap-2">
        {!focused && !readOnly && <span className="hidden text-xs text-muted-foreground 2xl:block">Camera ko kheench kar jagah badlein</span>}
        {!readOnly && (
          <Button size="sm" variant="outline" onClick={() => snapshotAll(shown)} data-testid="bulk-snapshot-all-button">
            <Camera className="mr-2 h-4 w-4" /> Screen ke photo
          </Button>
        )}
        <Button size="icon" variant="ghost" onClick={toggleFullscreen} title="Full screen" data-testid="fullscreen-button">
          <Maximize className="h-4 w-4" />
        </Button>
      </div>
    </footer>
  );
}
