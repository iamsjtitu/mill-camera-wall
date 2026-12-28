import { Radar } from "lucide-react";

export default function DeviceList({ devices, added, picked, onPick }) {
  if (!devices) {
    return (
      <div className="flex items-center gap-3 py-8 text-sm text-muted-foreground" data-testid="scan-progress">
        <Radar className="h-6 w-6 animate-spin text-primary" /> Network khoja ja raha hai...
      </div>
    );
  }
  if (!devices.length) {
    return <p className="py-6 text-sm text-muted-foreground" data-testid="scan-empty">Koi camera nahi mila. Check karein ki computer camera wale network se juda hai, ya IP se khud jodein.</p>;
  }
  const free = devices.filter((d) => !added.has(d.ip)).map((d) => d.ip);
  const toggle = (ip) => onPick(picked.includes(ip) ? picked.filter((x) => x !== ip) : [...picked, ip]);

  return (
    <div className="border">
      <label className="flex items-center gap-3 border-b bg-muted px-3 py-2 text-xs">
        <input type="checkbox" checked={free.length > 0 && picked.length === free.length} data-testid="scan-select-all"
          onChange={(e) => onPick(e.target.checked ? free : [])} />
        Sab chunein ({devices.length} mile)
      </label>
      <ul className="max-h-52 overflow-y-auto">
        {devices.map((d) => (
          <li key={d.ip}>
            <label className="flex items-center gap-3 px-3 py-1.5 font-mono text-xs hover:bg-muted">
              <input type="checkbox" disabled={added.has(d.ip)} checked={picked.includes(d.ip)}
                onChange={() => toggle(d.ip)} data-testid={`scan-device-${d.ip}`} />
              <span>{d.ip}</span>
              <span className="truncate text-muted-foreground">{d.name}</span>
              {added.has(d.ip) && <span className="ml-auto text-emerald-400">juda hua</span>}
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
