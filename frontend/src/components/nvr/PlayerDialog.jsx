import { useRef } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const SPEEDS = [1, 2, 4, 8];

export default function PlayerDialog({ item, onClose }) {
  const video = useRef(null);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl" data-testid="player-dialog">
        <DialogHeader>
          <DialogTitle>{item.camName}</DialogTitle>
          <DialogDescription className="font-mono">{item.start}</DialogDescription>
        </DialogHeader>
        <video ref={video} src={item.url} controls autoPlay className="max-h-[65vh] w-full bg-black" data-testid="playback-video" />
        <div className="flex flex-wrap gap-2">
          {SPEEDS.map((s) => (
            <Button key={s} size="sm" variant="outline" data-testid={`speed-${s}x`}
              onClick={() => { video.current.playbackRate = s; }}>{s}x</Button>
          ))}
          <Button size="sm" variant="secondary" className="ml-auto" onClick={() => api.openRecording(item.file)} data-testid="open-external-button">
            Computer ke video player mein kholein
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
