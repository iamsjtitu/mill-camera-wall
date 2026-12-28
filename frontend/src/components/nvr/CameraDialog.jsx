import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CameraForm from "./CameraForm";
import NvrForm from "./NvrForm";

export default function CameraDialog({ camera, onClose, act }) {
  const isEdit = !!camera.id;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto" data-testid="camera-dialog">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Camera badlein" : "Naya camera jodein"}</DialogTitle>
          <DialogDescription>Camera aur computer ek hi network par hone chahiye.</DialogDescription>
        </DialogHeader>
        {isEdit ? <CameraForm camera={camera} onClose={onClose} act={act} /> : (
          <Tabs defaultValue="single">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="single" data-testid="tab-single-camera">Ek camera</TabsTrigger>
              <TabsTrigger value="nvr" data-testid="tab-nvr">DVR / NVR (saare channel)</TabsTrigger>
            </TabsList>
            <TabsContent value="single"><CameraForm camera={camera} onClose={onClose} act={act} /></TabsContent>
            <TabsContent value="nvr"><NvrForm onClose={onClose} act={act} /></TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
