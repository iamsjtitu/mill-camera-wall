import { Camera, Circle, Maximize2, Minimize2, Pencil, Square } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api";
import CameraVideo from "./CameraVideo";
import RecBadge from "./RecBadge";
import { dragProps } from "./dragProps";
import ZoomBox from "./ZoomBox";
import { cropVisible } from "./cropVisible";
import { stampPhoto, takePhoto } from "./photo";

const Action = ({ title, onClick, testId, children }) => (
  <button title={title} onClick={(e) => { e.stopPropagation(); onClick(); }} data-testid={testId}
    className="rounded-sm bg-black/70 p-1.5 text-white hover:bg-primary hover:text-black">{children}</button>
);

export default function CameraTile({ camera, sharp, hidden, focused, compact, onToggleFocus, onRename, act, readOnly }) {
  const recording = camera.recordingSince > 0;
  const saved = ({ file }) => toast.success("Photo save ho gaya", { description: file, action: { label: "Dikhayein", onClick: () => api.showFile(file) } });
  const failed = (e) => toast.error(e.message);
  const takeSnapshot = () => takePhoto(camera).then(saved).catch(failed);
  const takeZoomPhoto = (frame, view) => {
    if (api.isDemo) return toast.info("Demo hai - zoom photo Windows software mein save hogi");
    // crop synchronously so the photo is the picture on screen at the moment of the click
    return new Promise((resolve) => resolve(cropVisible(frame, view)))
      .then((crop) => stampPhoto(crop, camera.name, new Date()))
      .then((bytes) => api.savePhoto(camera.id, bytes, true)).then(saved).catch(failed);
  };

  return (
    <div className={`group min-h-0 overflow-hidden border bg-black hover:border-primary ${focused ? "absolute inset-0 z-10" : "relative cursor-pointer"} ${hidden ? "hidden" : ""}`}
      onClick={focused ? undefined : onToggleFocus} {...(focused || readOnly ? {} : dragProps(camera.id, act))} data-testid={`camera-tile-${camera.id}`}>
      <ZoomBox enabled={focused} camId={camera.id} onPhoto={readOnly ? undefined : takeZoomPhoto}>
        {api.isDemo
          ? <img src={camera.preview} alt={camera.name} draggable={false} className="h-full w-full object-cover opacity-80" />
          : <CameraVideo cameraId={camera.id} sharp={sharp} />}
      </ZoomBox>
      <button title="Naam aur area badlein" disabled={readOnly} onClick={(e) => { e.stopPropagation(); onRename(camera); }} data-testid={`camera-name-${camera.id}`}
        className={`absolute left-1 top-1 flex max-w-[95%] items-center gap-1.5 bg-black/70 px-1.5 py-0.5 font-mono text-white hover:bg-primary hover:text-black ${compact ? "text-[9px]" : "text-[11px]"}`}>
        <span className="truncate">{camera.name}</span>
        {!readOnly && <Pencil className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-100" />}
      </button>
      {recording && <RecBadge since={camera.recordingSince} camId={camera.id} />}
      <div className={`absolute bottom-1 right-1 flex gap-1 transition-opacity focus-within:opacity-100 group-hover:opacity-100 ${recording ? "opacity-100" : "opacity-0"}`}>
        {!readOnly && <>
        <Action title="Photo lein" onClick={takeSnapshot} testId={`camera-snapshot-${camera.id}`}><Camera className="h-3.5 w-3.5" /></Action>
        <Action title={recording ? "Rok kar clip save karein" : "Clip record karein"} testId={`camera-record-toggle-${camera.id}`}
          onClick={() => act(() => api.setRecording(camera.id, !recording), recording ? undefined : "Clip record ho rahi hai, rokne par save hogi")}>
          {recording ? <Square className="h-3.5 w-3.5 fill-red-500 text-red-500" /> : <Circle className="h-3.5 w-3.5 fill-red-500 text-red-500" />}
        </Action>
        </>}
        <Action title="Bada dekhein" onClick={onToggleFocus} testId={`camera-fullscreen-${camera.id}`}>
          {focused ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </Action>
      </div>
    </div>
  );
}
