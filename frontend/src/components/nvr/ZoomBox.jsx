import { useEffect, useRef, useState } from "react";

const MAX = 8;
const NONE = { scale: 1, x: 0, y: 0 };
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

// Keeps the zoomed picture from being dragged outside its frame.
const bounded = (scale, x, y, box) => ({
  scale,
  x: clamp(x, box.width * (1 - scale), 0),
  y: clamp(y, box.height * (1 - scale), 0),
});

export default function ZoomBox({ enabled, camId, onPhoto, children }) {
  const [view, setView] = useState(NONE);
  const last = useRef(null);
  const frame = useRef(null);
  useEffect(() => { if (!enabled) setView(NONE); }, [enabled]);

  const zoom = (e) => {
    if (!enabled) return;
    const box = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - box.left;
    const py = e.clientY - box.top;
    const factor = e.deltaY < 0 ? 1.25 : 0.8;
    setView((v) => {
      const scale = clamp(v.scale * factor, 1, MAX);
      const ratio = scale / v.scale;
      return bounded(scale, px - (px - v.x) * ratio, py - (py - v.y) * ratio, box);
    });
  };
  const pan = (e) => {
    if (!last.current) return;
    const dx = e.clientX - last.current.x;
    const dy = e.clientY - last.current.y;
    last.current = { x: e.clientX, y: e.clientY };
    const box = e.currentTarget.getBoundingClientRect();
    setView((v) => bounded(v.scale, v.x + dx, v.y + dy, box));
  };
  const grab = (e) => {
    if (view.scale === 1) return;
    last.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const release = () => { last.current = null; };

  return (
    <>
      <div ref={frame} className={`h-full w-full ${view.scale > 1 ? "cursor-grab active:cursor-grabbing" : ""}`} data-testid={`zoom-area-${camId}`} data-zoomed={view.scale > 1 ? "" : undefined}
        onWheel={zoom} onPointerDown={grab} onPointerMove={pan} onPointerUp={release} onPointerCancel={release}>
        <div className="h-full w-full origin-top-left select-none" data-testid={`zoom-content-${camId}`}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}>{children}</div>
      </div>
      {enabled && (
        <div className={`absolute right-1 top-1 flex items-center gap-2 bg-black/70 px-2 py-1 font-mono text-[11px] text-white ${view.scale > 1 ? "" : "[@media(pointer:coarse)]:hidden"}`}>
          <span data-testid="zoom-level">{view.scale > 1 ? `Zoom ${view.scale.toFixed(1)}x` : "Mouse wheel se zoom"}</span>
          {view.scale > 1 && onPhoto && (
            <button className="bg-emerald-500 px-2 text-black" onClick={() => onPhoto(frame.current, view)} data-testid="zoom-photo-button">
              Zoom photo
            </button>
          )}
          {view.scale > 1 && (
            <button className="bg-primary px-2 text-black" onClick={() => setView(NONE)} data-testid="zoom-reset-button">Reset</button>
          )}
        </div>
      )}
    </>
  );
}
