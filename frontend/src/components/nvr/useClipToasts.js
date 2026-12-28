import { useEffect } from "react";
import { toast } from "sonner";
import { api } from "@/api";

// Shows "clip saved" the same way a photo does, including when a clip ends by itself.
export function useClipToasts(refresh) {
  useEffect(() => api.onClip(({ file, warning, error, demo }) => {
    if (demo) toast.info("Demo hai - asli clip Windows software mein save hogi");
    else if (error) toast.error(error);
    else {
      toast.success("Clip save ho gayi", {
        description: warning ? `${warning}. ${file}` : file,
        action: { label: "Dikhayein", onClick: () => api.showFile(file) },
      });
    }
    refresh();
  }), [refresh]);
}
