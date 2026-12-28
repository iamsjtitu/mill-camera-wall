import { useRef } from "react";

const MIN_PX = 50;

// One-finger sideways swipe: left shows the next camera, right the previous one.
export function useSwipe(active, onStep) {
  const start = useRef(null);
  if (!active) return {};
  return {
    onTouchStart: (e) => {
      const blocked = e.touches.length > 1 || e.target.closest("button, [data-zoomed]");
      start.current = blocked ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    onTouchEnd: (e) => {
      if (!start.current) return;
      const dx = e.changedTouches[0].clientX - start.current.x;
      const dy = e.changedTouches[0].clientY - start.current.y;
      start.current = null;
      if (Math.abs(dx) >= MIN_PX && Math.abs(dx) > Math.abs(dy) * 1.5) onStep(dx < 0 ? 1 : -1);
    },
    onTouchCancel: () => { start.current = null; },
  };
}
