import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PhotoViewer from "./PhotoViewer";

const PAGE = 60;

export default function PhotosView({ act }) {
  const [items, setItems] = useState(null);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [openFile, setOpenFile] = useState(null);

  const load = () => api.listPhotos().then(setItems).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);

  const names = [...new Set((items || []).map((p) => p.camName))].sort();
  const shown = (items || []).filter((p) => (!name || p.camName === name) && (!date || p.date === date));
  const index = shown.findIndex((p) => p.file === openFile);
  const remove = async (photo) => {
    if (!window.confirm(`${photo.camName} ${photo.start} ki photo hamesha ke liye mitayein?`)) return;
    const next = shown[index + 1] || shown[index - 1];
    if (await act(() => api.deleteRecording(photo.file), "Photo mita di")) setOpenFile(next?.file || null);
    load();
  };

  return (
    <div className="flex h-full flex-col gap-3 p-6" data-testid="photos-view">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-4 text-2xl font-bold">Save ki hui photos</h2>
        <select value={name} onChange={(e) => { setName(e.target.value); setLimit(PAGE); }} data-testid="photo-camera-filter"
          className="h-9 rounded-md border border-input bg-popover px-3 text-sm">
          <option value="">Saare camera</option>
          {names.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <Input type="date" value={date} onChange={(e) => { setDate(e.target.value); setLimit(PAGE); }} className="w-44" data-testid="photo-date-filter" />
        <Button variant="outline" size="sm" onClick={() => act(api.openFolder)} data-testid="photo-open-folder-button">Folder kholein</Button>
        <span className="ml-auto font-mono text-xs text-muted-foreground" data-testid="photo-summary">{shown.length} photo</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {items && !shown.length && <p className="p-6 text-sm text-muted-foreground" data-testid="photos-empty">Koi photo nahi hai. Live screen par camera button se photo lein.</p>}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {shown.slice(0, limit).map((p, i) => (
            <button key={p.file} onClick={() => setOpenFile(p.file)} data-testid={`photo-card-${i}`}
              className="border bg-card text-left hover:border-primary">
              <img src={p.url} alt={p.camName} loading="lazy" className="aspect-video w-full bg-black object-contain" />
              <span className="block truncate px-2 pt-1 text-sm">{p.camName}{p.zoom && <span className="ml-2 text-xs text-emerald-400">zoom</span>}</span>
              <span className="block px-2 pb-1 font-mono text-[11px] text-muted-foreground">{p.start}</span>
            </button>
          ))}
        </div>
        {shown.length > limit && (
          <Button variant="outline" className="mt-4" onClick={() => setLimit(limit + PAGE)} data-testid="photo-load-more-button">Aur dikhayein</Button>
        )}
      </div>
      {index >= 0 && <PhotoViewer photos={shown} index={index} onShow={setOpenFile} onDelete={remove} act={act} />}
    </div>
  );
}
