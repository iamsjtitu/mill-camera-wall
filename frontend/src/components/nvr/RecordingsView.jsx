import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import RecordingRow from "./RecordingRow";
import PlayerDialog from "./PlayerDialog";

export default function RecordingsView({ cameras, act }) {
  const [items, setItems] = useState(null);
  const [camId, setCamId] = useState("");
  const [date, setDate] = useState("");
  const [playing, setPlaying] = useState(null);

  const load = useCallback(() => api.listRecordings().then(setItems).catch((e) => toast.error(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const shown = (items || []).filter((r) => (!camId || r.camId === camId) && (!date || r.date === date));
  const gb = shown.reduce((sum, r) => sum + r.size, 0) / 1024 ** 3;
  const remove = async (r) => {
    if (!window.confirm(`${r.camName} ${r.start} ki recording hamesha ke liye mitayein?`)) return;
    await act(() => api.deleteRecording(r.file), "Recording mita di");
    load();
  };

  return (
    <div className="flex h-full flex-col gap-3 p-6" data-testid="recordings-view">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-4 text-2xl font-bold">Recordings</h2>
        <select value={camId} onChange={(e) => setCamId(e.target.value)} data-testid="recording-camera-filter"
          className="h-9 rounded-md border border-input bg-popover px-3 text-sm">
          <option value="">Saare camera</option>
          {cameras.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" data-testid="recording-date-filter" />
        <Button variant="outline" size="sm" onClick={load} data-testid="recording-refresh-button">Refresh</Button>
        <Button variant="outline" size="sm" onClick={() => act(api.openFolder)} data-testid="recording-open-folder-button">Folder kholein</Button>
        <span className="ml-auto font-mono text-xs text-muted-foreground" data-testid="recording-summary">{shown.length} file · {gb.toFixed(2)} GB</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto border bg-card">
        {items && !shown.length && <p className="p-6 text-sm text-muted-foreground" data-testid="recordings-empty">Koi recording nahi mili. Live screen par record button dabayein.</p>}
        {shown.map((r, i) => <RecordingRow key={r.file} item={r} index={i} onPlay={setPlaying} onDelete={remove} act={act} />)}
      </div>
      {playing && <PlayerDialog item={playing} onClose={() => setPlaying(null)} />}
    </div>
  );
}
