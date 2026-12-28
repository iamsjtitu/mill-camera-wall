import { useState } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "./fields";

export default function NameDialog({ camera, areas, onClose, act }) {
  const [name, setName] = useState(camera.name);
  const [zone, setZone] = useState(camera.zone || "");

  const save = async (e) => {
    e.preventDefault();
    if (await act(() => api.setLabels([{ id: camera.id, name: name.trim(), zone: zone.trim() }]), "Naam save ho gaya")) onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md" data-testid="name-dialog">
        <DialogHeader>
          <DialogTitle>Camera ka naam aur area</DialogTitle>
          <DialogDescription>Likhein ki ye camera kahan laga hai.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-3">
          <Field label="Camera ka naam" id="rename-name-input" value={name} onChange={setName} required autoFocus />
          <Field label="Area (jaise Gate, Godown, Packing)" id="rename-zone-input" value={zone} onChange={setZone} list="area-options" />
          <datalist id="area-options">{areas.map((a) => <option key={a} value={a} />)}</datalist>
          <div className="flex justify-end">
            <Button type="submit" data-testid="rename-save-button">Save karein</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
