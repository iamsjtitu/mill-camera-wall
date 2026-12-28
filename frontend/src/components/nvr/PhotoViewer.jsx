import { ChevronLeft, ChevronRight, FolderOpen, Trash2 } from "lucide-react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function PhotoViewer({ photos, index, onShow, onDelete, act }) {
  const photo = photos[index];
  const go = (step) => onShow(photos[index + step]?.file || photo.file);
  const onKey = (e) => {
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "ArrowRight") go(1);
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onShow(null)}>
      <DialogContent className="max-w-5xl" data-testid="photo-viewer" onKeyDown={onKey}>
        <DialogHeader>
          <DialogTitle>{photo.camName}</DialogTitle>
          <DialogDescription className="font-mono">{photo.start} · {index + 1}/{photos.length}</DialogDescription>
        </DialogHeader>
        <img src={photo.url} alt={photo.camName} className="max-h-[65vh] w-full bg-black object-contain" data-testid="photo-viewer-image" />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={index === 0} onClick={() => go(-1)} data-testid="photo-prev-button">
            <ChevronLeft className="mr-1 h-4 w-4" /> Pichhli
          </Button>
          <Button size="sm" variant="outline" disabled={index === photos.length - 1} onClick={() => go(1)} data-testid="photo-next-button">
            Agli <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
          <Button size="sm" variant="secondary" className="ml-auto" onClick={() => act(() => api.showFile(photo.file))} data-testid="photo-show-button">
            <FolderOpen className="mr-2 h-4 w-4" /> Folder mein dikhayein
          </Button>
          <Button size="sm" variant="destructive" onClick={() => onDelete(photo)} data-testid="photo-delete-button">
            <Trash2 className="mr-2 h-4 w-4" /> Mitayein
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
