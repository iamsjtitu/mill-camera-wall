import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "./fields";
import CameraChecklist from "./CameraChecklist";

// area === "" creates a new area; otherwise edits that one.
export default function AreaDialog({ area, cameras, onClose, onSaved, act }) {
  const members = cameras.filter((c) => area && c.zone === area).map((c) => c.id);
  const [name, setName] = useState(area);
  const [picked, setPicked] = useState(members);

  const apply = async (zone, ids, message) => {
    const changes = cameras.filter((c) => ids.includes(c.id) || members.includes(c.id))
      .map((c) => ({ id: c.id, zone: ids.includes(c.id) ? zone : "" }));
    if (!(await act(() => api.setLabels(changes), message))) return;
    onSaved(ids.length ? zone : "");
    onClose();
  };
  const save = (e) => {
    e.preventDefault();
    if (!name.trim() || !picked.length) return toast.error("Area ka naam likhein aur kam se kam ek camera chunein");
    return apply(name.trim(), picked, "Area screen save ho gayi");
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto" data-testid="area-dialog">
        <DialogHeader>
          <DialogTitle>{area ? "Area screen badlein" : "Nayi area screen"}</DialogTitle>
          <DialogDescription>Ek camera ek hi area mein rehta hai.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-3">
          <Field label="Area ka naam" id="area-name-input" value={name} onChange={setName} placeholder="Godown" autoFocus />
          <CameraChecklist cameras={cameras} picked={picked} onPick={setPicked} />
          <div className="flex justify-between gap-2">
            {area ? (
              <Button type="button" variant="outline" data-testid="area-delete-button"
                onClick={() => apply("", [], "Area hata diya")}>Area hatayein</Button>
            ) : <span />}
            <Button type="submit" data-testid="area-save-button">Save karein</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
