import { useEffect, useRef, useState } from "react";
import { api } from "@/api";
import { attachStream } from "./attachStream";
import { useQuality } from "./QualitySelect";
import { quality as picture } from "./quality";

// overlay: a sharper picture that stays invisible until it plays, on top of the connected one.
export default function LivePlayer({ cameraId, quality, overlay }) {
  const videoRef = useRef(null);
  const [status, setStatus] = useState({ state: "connecting", message: "" });
  const [transcode, setTranscode] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // only internet viewers reconnect when the picture level changes
  const { level } = useQuality();
  const netLevel = api.isRemote ? level : 0;

  useEffect(() => {
    let retry;
    setStatus({ state: "connecting", message: "" });
    const detach = attachStream({
      video: videoRef.current,
      cushion: api.isRemote ? 2 : 0,
      onStall: picture.stall,
      start: (onMessage) => api.startStream(cameraId, { quality, transcode }, onMessage),
      onPlaying: () => setStatus({ state: "playing", message: "" }),
      onBlocked: () => setStatus({ state: "blocked", message: "" }),
      onUnsupported: () => (transcode
        ? setStatus({ state: "error", message: "Is camera ka video format nahi chal raha" })
        : setTranscode(true)),
      onError: (message) => {
        setStatus({ state: "error", message });
        clearTimeout(retry);
        retry = setTimeout(() => setAttempt((a) => a + 1), 5000);
      },
    });
    return () => {
      clearTimeout(retry);
      detach();
    };
  }, [cameraId, quality, transcode, attempt, netLevel]);

  return (
    <div className={overlay ? `absolute inset-0 bg-black ${status.state === "playing" ? "" : "opacity-0"}` : "relative h-full w-full"}
      data-waiting={overlay && status.state !== "playing" ? "" : undefined}>
      <video ref={videoRef} muted autoPlay playsInline className="h-full w-full object-contain" />
      {!overlay && status.state !== "playing" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-2 text-center font-mono text-[11px]"
          data-testid={`stream-status-${cameraId}`}>
          {status.state === "error" && <span className="text-amber-400">{status.message}<br />Dobara koshish ho rahi hai...</span>}
          {status.state === "connecting" && <span className="text-muted-foreground">Jud raha hai...</span>}
          {status.state === "blocked" && (
            <button className="bg-primary px-3 py-2 text-black" data-testid={`stream-tap-play-${cameraId}`}
              onClick={(e) => { e.stopPropagation(); videoRef.current.play(); }}>Video chalane ke liye tap karein</button>
          )}
        </div>
      )}
    </div>
  );
}
