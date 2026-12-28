import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { dragProps } from "./dragProps";

export default function Sidebar({ cameras, focusId, onFocus, onEdit, onRemove, act }) {
  const [query, setQuery] = useState("");
  const q = query.toLowerCase();
  const shown = cameras.filter((c) => `${c.name} ${c.zone} ${c.host}`.toLowerCase().includes(q));

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r bg-card md:flex">
      <div className="space-y-2 p-3">
        <p className="font-mono text-xs text-muted-foreground" data-testid="camera-count">CAMERA: {cameras.length}</p>
        <Input placeholder="Naam, area ya IP" value={query} onChange={(e) => setQuery(e.target.value)} data-testid="camera-search-input" />
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {shown.map((cam) => (
          <li key={cam.id} {...dragProps(cam.id, act)} data-testid={`sidebar-row-${cam.id}`} className={`group flex items-center border-l-2 ${focusId === cam.id ? "border-primary bg-accent" : "border-transparent hover:bg-muted"}`}>
            <button className="min-w-0 flex-1 px-3 py-2 text-left" onClick={() => onFocus(cam.id)} data-testid={`sidebar-camera-${cam.id}`}>
              <span className="flex items-center gap-2 text-sm">
                {cam.recordingSince > 0 && <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" />}
                <span className="truncate">{cam.name}</span>
              </span>
              <span className="block truncate font-mono text-[11px] text-muted-foreground">
                {[cam.zone, cam.host || "manual link"].filter(Boolean).join(" · ")}
              </span>
            </button>
            <button className="p-2 text-muted-foreground hover:text-primary" title="Badlein" onClick={() => onEdit(cam)} data-testid={`edit-camera-${cam.id}`}>
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button className="p-2 text-muted-foreground hover:text-red-400" title="Hatayein" onClick={() => onRemove(cam)} data-testid={`delete-camera-${cam.id}`}>
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
