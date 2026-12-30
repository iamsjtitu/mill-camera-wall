import LivePlayer from "./LivePlayer";
import { isTv } from "./isTv";

// The light stream stays connected all the time; the full one is added only while a sharp view is needed.
export default function CameraVideo({ cameraId, sharp }) {
  if (isTv) return <LivePlayer cameraId={cameraId} quality={sharp ? "main" : "sub"} />;
  return (
    <div className="relative h-full w-full">
      <LivePlayer cameraId={cameraId} quality="sub" />
      {sharp && <LivePlayer cameraId={cameraId} quality="main" overlay />}
    </div>
  );
}
