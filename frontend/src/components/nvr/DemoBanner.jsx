import { useEffect, useState } from "react";
import { Download } from "lucide-react";

const BACKEND = process.env.REACT_APP_BACKEND_URL;

export default function DemoBanner() {
  const [info, setInfo] = useState(null);
  useEffect(() => {
    fetch(`${BACKEND}/api/download/info`).then((r) => r.json()).then(setInfo).catch(() => {});
  }, []);

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-3 bg-amber-500 px-4 py-1.5 text-xs font-medium text-black" data-testid="demo-banner">
      <span>DEMO: ye sample camera aur photo hain. Asli camera Windows software mein chalenge.</span>
      {info?.available && (
        <a href={`${BACKEND}/api/download/windows`} className="ml-auto flex items-center gap-2 bg-black px-3 py-1 text-amber-300 hover:bg-neutral-800" data-testid="download-windows-button">
          <Download className="h-3.5 w-3.5" /> Windows software download ({info.sizeMB} MB)
        </a>
      )}
    </div>
  );
}
