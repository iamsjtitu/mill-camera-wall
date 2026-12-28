import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AreaBar({ areas, cameras, active, onSelect, onCreate, onEdit }) {
  const tab = (key, label, count, testId) => (
    <Button key={testId} size="sm" variant={active === key ? "default" : "outline"} className="h-8 shrink-0"
      onClick={() => onSelect(key)} data-testid={testId}>
      {label} <span className="ml-1.5 font-mono text-[11px] opacity-70">{count}</span>
    </Button>
  );
  return (
    <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b bg-card px-3 py-1.5" data-testid="area-bar">
      {tab("", "Saare camera", cameras.length, "area-tab-all")}
      {areas.map((a) => tab(a, a, cameras.filter((c) => c.zone === a).length, `area-tab-${a}`))}
      {active && onCreate && (
        <Button size="sm" variant="ghost" className="h-8 shrink-0" onClick={() => onEdit(active)} data-testid="area-edit-button">
          <Pencil className="mr-1.5 h-3.5 w-3.5" /> Badlein
        </Button>
      )}
      {onCreate && (
        <Button size="sm" variant="ghost" className="h-8 shrink-0 text-primary" onClick={onCreate} data-testid="area-create-button">
          <Plus className="mr-1.5 h-3.5 w-3.5" /> Area screen banayein
        </Button>
      )}
    </div>
  );
}
