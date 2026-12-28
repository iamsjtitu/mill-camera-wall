import { Camera, Circle, Maximize2, Minimize2, Square } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api";
import LivePlayer from "./LivePlayer";

const Action = ({ title, onClick, testId, children }) => (
  <button title={title} onClick={(e) => { e.stopPropagation(); onClick(); }} data-testid={testId}
    className="rounded-sm bg-black/70 p-1.5 text-white hover:bg-primary hover:text-black">{children}</button>
);

export default function CameraTile({ camera, single, focused, compact, onToggleFocus, act }) {
  const takeSnapshot = () => api.snapshot(camera.id)
    .then(({ file }) => toast.success("Photo save ho gaya", { description: file, action: { label: "Dikhayein", onClick: () => api.showFile(file) } }))
    .catch((e) => toast.error(e.message));

  return (
    <div className={`group relative min-h-0 overflow-hidden border bg-black hover:border-primary ${focused ? "" : "cursor-pointer"}`}
      onClick={focused ? undefined : onToggleFocus} data-testid={`camera-tile-${camera.id}`}>
      {api.isDemo
        ? <img src={camera.preview} alt={camera.name} className="h-full w-full object-cover opacity-80" />
        : <LivePlayer cameraId={camera.id} quality={single ? "main" : "sub"} />}
      <div className={`pointer-events-none absolute left-1 top-1 flex max-w-[95%] items-center gap-1.5 bg-black/70 px-1.5 py-0.5 font-mono text-white ${compact ? "text-[9px]" : "text-[11px]"}`}>
        {camera.record && !camera.recError && <span className="rec-dot h-2 w-2 shrink-0 rounded-full bg-red-500" data-testid={`rec-indicator-${camera.id}`} />}
        <span className="truncate">{camera.name}</span>
      </div>
      {camera.recError && (
        <p className="absolute bottom-1 left-1 bg-red-950 px-1.5 text-[10px] text-red-200" data-testid={`rec-error-${camera.id}`}>
          Recording ruki: {camera.recError}
        </p>
      )}
      <div className="absolute bottom-1 right-1 flex gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
        <Action title="Photo lein" onClick={takeSnapshot} testId={`camera-snapshot-${camera.id}`}><Camera className="h-3.5 w-3.5" /></Action>
        <Action title={camera.record ? "Recording rokein" : "Record karein"} testId={`camera-record-toggle-${camera.id}`}
          onClick={() => act(() => api.setRecording(camera.id, !camera.record), camera.record ? "Recording band" : "Recording shuru")}>
          {camera.record ? <Square className="h-3.5 w-3.5 fill-current" /> : <Circle className="h-3.5 w-3.5 fill-red-500 text-red-500" />}
        </Action>
        <Action title="Bada dekhein" onClick={onToggleFocus} testId={`camera-fullscreen-${camera.id}`}>
          {focused ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </Action>
      </div>
    </div>
  );
}
