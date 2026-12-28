import { api } from "@/api";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function DeleteCameraDialog({ camera, onClose, act }) {
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{camera.name} hatayein?</AlertDialogTitle>
          <AlertDialogDescription>Camera list se hat jayega. Save ki hui photo aur clip computer mein rahengi.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel data-testid="delete-cancel-button">Rehne dein</AlertDialogCancel>
          <AlertDialogAction data-testid="delete-confirm-button"
            onClick={() => act(() => api.removeCamera(camera.id), "Camera hata diya")}>Hatayein</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
