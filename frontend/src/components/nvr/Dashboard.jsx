import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/api";
import TopBar from "./TopBar";
import Sidebar from "./Sidebar";
import LiveView from "./LiveView";
import RecordingsView from "./RecordingsView";
import PhotosView from "./PhotosView";
import SettingsView from "./SettingsView";
import CameraDialog from "./CameraDialog";
import DiscoveryDialog from "./DiscoveryDialog";
import DeleteCameraDialog from "./DeleteCameraDialog";
import DemoBanner from "./DemoBanner";
import { useClipToasts } from "./useClipToasts";
import UpdateBanner from "./UpdateBanner";

export default function Dashboard({ onLock }) {
  const [data, setData] = useState(null);
  const [view, setView] = useState("live");
  const [focusId, setFocusId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [scanOpen, setScanOpen] = useState(false);

  const refresh = useCallback(() => api.getState().then(setData).catch(() => {}), []);
  useClipToasts(refresh);
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 4000);
    return () => clearInterval(timer);
  }, [refresh]);

  const act = async (fn, success) => {
    try {
      const result = await fn();
      if (success) toast.success(typeof success === "function" ? success(result) : success);
      await refresh();
      return true;
    } catch (e) {
      toast.error(e.message);
      return false;
    }
  };

  if (!data) return null;
  const { cameras, settings } = data;
  const focus = (id) => { setView("live"); setFocusId(id); };

  return (
    <div className="flex h-full flex-col">
      {api.isDemo && <DemoBanner />}
      <UpdateBanner />
      <TopBar settings={settings} cameras={cameras} view={view} onView={setView} onLock={onLock}
        onAdd={() => setEditing({})} onScan={() => setScanOpen(true)} />
      <div className="flex min-h-0 flex-1">
        <Sidebar cameras={cameras} focusId={focusId} onFocus={focus} onEdit={setEditing} onRemove={setRemoving} act={act} />
        <main className="min-w-0 flex-1">
          {/* stays mounted on other tabs so the cameras remain connected */}
          <div className={view === "live" ? "h-full" : "hidden"}>
            <LiveView active={view === "live"} cameras={cameras} focusId={focusId} onFocus={setFocusId} act={act}
              onAdd={() => setEditing({})} onScan={() => setScanOpen(true)} />
          </div>
          {view === "photos" && <PhotosView act={act} />}
          {view === "recordings" && <RecordingsView act={act} />}
          {view === "settings" && <SettingsView settings={settings} act={act} />}
        </main>
      </div>
      {editing && <CameraDialog camera={editing} onClose={() => setEditing(null)} act={act} />}
      {scanOpen && <DiscoveryDialog cameras={cameras} onClose={() => setScanOpen(false)} act={act} />}
      {removing && <DeleteCameraDialog camera={removing} onClose={() => setRemoving(null)} act={act} />}
    </div>
  );
}
