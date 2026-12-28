import { useEffect } from "react";

const BUSY = 'input, select, textarea, video[controls]';

// Left / right arrows step through cameras; dialogs and form fields keep the keys.
export function useArrowKeys(active, onStep) {
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step || e.altKey || e.ctrlKey || e.metaKey || e.target.matches?.(BUSY)) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      e.preventDefault();
      onStep(step);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onStep]);
}
