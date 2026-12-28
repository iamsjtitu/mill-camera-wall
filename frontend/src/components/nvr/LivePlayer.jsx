import { useEffect, useRef, useState } from "react";
import { api } from "@/api";
import { attachStream } from "./attachStream";

export default function LivePlayer({ cameraId, quality }) {
  const videoRef = useRef(null);
  const [status, setStatus] = useState({ state: "connecting", message: "" });
  const [transcode, setTranscode] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let retry;
    setStatus({ state: "connecting", message: "" });
    const detach = attachStream({
      video: videoRef.current,
      start: (onMessage) => api.startStream(cameraId, { quality, transcode }, onMessage),
      onPlaying: () => setStatus({ state: "playing", message: "" }),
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
  }, [cameraId, quality, transcode, attempt]);

  return (
    <div className="relative h-full w-full">
      <video ref={videoRef} muted autoPlay playsInline className="h-full w-full object-contain" />
      {status.state !== "playing" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-2 text-center font-mono text-[11px]"
          data-testid={`stream-status-${cameraId}`}>
          {status.state === "error"
            ? <span className="text-amber-400">{status.message}<br />Dobara koshish ho rahi hai...</span>
            : <span className="text-muted-foreground">Jud raha hai...</span>}
        </div>
      )}
    </div>
  );
}
