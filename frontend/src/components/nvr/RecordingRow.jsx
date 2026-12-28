import { FolderOpen, Play, Trash2 } from "lucide-react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";

export default function RecordingRow({ item, index, onPlay, onDelete, act }) {
  return (
    <div className="flex items-center gap-4 border-b px-4 py-2 hover:bg-muted" data-testid={`recording-row-${index}`}>
      <span className="w-44 font-mono text-xs">{item.start}</span>
      <span className="min-w-0 flex-1 truncate text-sm">{item.camName}</span>
      <span className="font-mono text-xs text-muted-foreground">{(item.size / 1024 ** 2).toFixed(1)} MB</span>
      <Button size="icon" variant="ghost" title="Chalayein" onClick={() => (api.isDemo ? act(api.openRecording) : onPlay(item))} data-testid={`recording-play-${index}`}>
        <Play className="h-4 w-4" />
      </Button>
      <Button size="icon" variant="ghost" title="Folder mein dikhayein" onClick={() => act(() => api.showFile(item.file))} data-testid={`recording-show-${index}`}>
        <FolderOpen className="h-4 w-4" />
      </Button>
      <Button size="icon" variant="ghost" title="Mitayein" onClick={() => onDelete(item)} data-testid={`recording-delete-${index}`}>
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}
