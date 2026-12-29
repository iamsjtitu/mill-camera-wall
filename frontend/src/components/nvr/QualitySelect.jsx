import { useEffect, useSyncExternalStore } from "react";
import { quality } from "./quality";

const NOW = ["saaf", "halki", "sabse halki"];

export const useQuality = () => useSyncExternalStore(quality.subscribe, quality.get);

export default function QualitySelect() {
  const { mode, level } = useQuality();
  useEffect(() => {
    const timer = setInterval(() => !document.hidden && quality.tick(), 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      Picture
      <select value={mode} onChange={(e) => quality.setMode(e.target.value)} data-testid="quality-select"
        className="h-8 rounded-md border border-input bg-popover px-2 text-sm text-foreground">
        <option value="auto">Auto ({NOW[level]})</option>
        <option value="high">Hamesha saaf</option>
        <option value="low">Kam data</option>
      </select>
    </label>
  );
}
