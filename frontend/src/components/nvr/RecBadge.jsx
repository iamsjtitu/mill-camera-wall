import { useEffect, useState } from "react";

const pad = (n) => String(n).padStart(2, "0");

export default function RecBadge({ since, camId }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((now - since) / 1000));
  return (
    <span className="pointer-events-none absolute bottom-1 left-1 flex items-center gap-1.5 bg-red-700 px-1.5 py-0.5 font-mono text-[11px] text-white"
      data-testid={`rec-indicator-${camId}`}>
      <span className="rec-dot h-2 w-2 rounded-full bg-white" /> REC {pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}
    </span>
  );
}
