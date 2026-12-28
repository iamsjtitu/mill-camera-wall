import { useEffect, useState } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import RecordingRow from "./RecordingRow";
import PlayerDialog from "./PlayerDialog";
import { toast } from "sonner";

export default function RecordingsView({ act }) {
  const [items, setItems] = useState(null);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [playing, setPlaying] = useState(null);

  const load = () => api.listRecordings().then(setItems).catch((e) => toast.error(e.message));
  useEffect(() => {
    load();
    return api.onClip(() => load());
  }, []);

  const names = [...new Set((items || []).map((r) => r.camName))];
  const shown = (items || []).filter((r) => (!name || r.camName === name) && (!date || r.date === date));
  const remove = async (r) => {
    if (!window.confirm(`${r.camName} ${r.start} ki clip hamesha ke liye mitayein?`)) return;
    await act(() => api.deleteRecording(r.file), "Clip mita di");
    load();
  };

  return (
    <div className="flex h-full flex-col gap-3 p-6" data-testid="recordings-view">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-4 text-2xl font-bold">Save ki hui clips</h2>
        <select value={name} onChange={(e) => setName(e.target.value)} data-testid="recording-camera-filter"
          className="h-9 rounded-md border border-input bg-popover px-3 text-sm">
          <option value="">Saare camera</option>
          {names.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" data-testid="recording-date-filter" />
        <Button variant="outline" size="sm" onClick={() => act(api.openFolder)} data-testid="recording-open-folder-button">Folder kholein</Button>
        <span className="ml-auto font-mono text-xs text-muted-foreground" data-testid="recording-summary">{shown.length} clip</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto border bg-card">
        {items && !shown.length && <p className="p-6 text-sm text-muted-foreground" data-testid="recordings-empty">Koi clip nahi hai. Camera par record button dabayein, phir dobara dabakar rokein.</p>}
        {shown.map((r, i) => <RecordingRow key={r.file} item={r} index={i} onPlay={setPlaying} onDelete={remove} act={act} />)}
      </div>
      {playing && <PlayerDialog item={playing} onClose={() => setPlaying(null)} />}
    </div>
  );
}
