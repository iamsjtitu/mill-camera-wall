import { useEffect, useState } from "react";
import { Cctv } from "lucide-react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import CameraTile from "./CameraTile";
import GridControls from "./GridControls";
import AreaBar from "./AreaBar";
import AreaDialog from "./AreaDialog";
import NameDialog from "./NameDialog";
import { useEscape } from "./useEscape";
import { useArrowKeys } from "./useArrowKeys";
import { useSwipe } from "./useSwipe";
import { isTv } from "./isTv";
import { useKept } from "./useKept";

// internet viewers start with fewer streams to spare the mill's upload speed
// full quality for up to HD_MAX tiles; phones start with it off to save mobile data
const HD_MAX = 4;
// internet viewers use the separate slow-internet switch instead
const savedHd = () => !api.isRemote && localStorage.getItem("hd") !== "0";

const savedLayout = () => Number(localStorage.getItem("layout")) || (api.isRemote ? 4 : 16);

export default function LiveView({ cameras, focusId, onFocus, onAdd, onScan, act, readOnly, active = true }) {
  const [chosen, setLayout] = useState(savedLayout);
  const layout = isTv ? 1 : chosen;
  const [page, setPage] = useState(0);
  const [hd, setHd] = useState(savedHd);
  const [savedArea, setArea] = useState(() => localStorage.getItem("area") || "");
  const [areaEdit, setAreaEdit] = useState(null);
  const [renaming, setRenaming] = useState(null);

  const areas = [...new Set(cameras.map((c) => c.zone).filter(Boolean))].sort();
  const area = areas.includes(savedArea) ? savedArea : "";
  const list = area ? cameras.filter((c) => c.zone === area) : cameras;
  const pages = Math.max(1, Math.ceil(list.length / layout));
  const current = Math.min(page, pages - 1);
  const focused = cameras.find((c) => c.id === focusId);
  const onPageNow = list.slice(current * layout, (current + 1) * layout);
  const shown = focused ? [focused] : onPageNow;
  // an area screen grows its tiles to fill the space when it has few cameras
  const columns = Math.min(Math.sqrt(layout), area ? Math.ceil(Math.sqrt(list.length)) : 6);
  const rows = area ? Math.ceil(onPageNow.length / columns) : columns;
  // the big view lies on top of the grid, so the tiles under it stay connected
  const visible = new Set([...(isTv && focused ? [] : onPageNow), ...shown].map((c) => c.id));
  const kept = useKept([...visible]);
  const sharpGrid = columns === 1 || (hd && onPageNow.length <= HD_MAX);
  const selectArea = (next) => { setArea(next); setPage(0); onFocus(null); };

  useEffect(() => localStorage.setItem("layout", String(chosen)), [chosen]);
  useEffect(() => localStorage.setItem("area", savedArea), [savedArea]);
  useEffect(() => { if (!api.isRemote) localStorage.setItem("hd", hd ? "1" : "0"); }, [hd]);
  useEscape(active && !!focusId, () => onFocus(null));
  const stepCamera = (step) => {
    // stay inside the area screen unless the open camera came from outside it
    const order = list.some((c) => c.id === focused.id) ? list : cameras;
    const index = order.findIndex((c) => c.id === focused.id);
    onFocus(order[(index + step + order.length) % order.length].id);
  };
  // on a TV the remote's left / right also change the camera without opening the big view
  useArrowKeys(active && (!!focused || isTv), focused ? stepCamera : (step) => setPage((current + step + pages) % pages));
  const swipe = useSwipe(!!focused, stepCamera);

  if (!cameras.length && readOnly) {
    return <p className="p-10 text-muted-foreground">Abhi koi camera nahi juda hai. Password dalkar camera jodein.</p>;
  }

  if (!cameras.length) {
    return (
      <div className="flex h-full flex-col items-start justify-center gap-4 px-6 sm:px-20" data-testid="empty-state">
        <Cctv className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-3xl font-bold">Abhi koi camera nahi hai</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Network par camera khojein, ya IP address se khud jodein. DVR/NVR ke saare channel ek saath bhi jud jaate hain.
        </p>
        <div className="flex gap-3">
          <Button onClick={onScan} data-testid="empty-scan-button">Network khojein</Button>
          <Button variant="outline" onClick={onAdd} data-testid="empty-add-button">Camera jodein</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <AreaBar areas={areas} cameras={cameras} active={area} onSelect={selectArea}
        onCreate={readOnly ? undefined : () => setAreaEdit("")} onEdit={setAreaEdit} />
      <div className={`min-h-0 flex-1 p-1 ${focused ? "touch-pan-y" : ""}`} data-testid="camera-stage" {...swipe}>
        <div className="tile-grid relative" data-testid="camera-grid"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
          {cameras.filter((c) => kept.has(c.id)).map((cam) => {
            const big = cam.id === focused?.id;
            return (
              <CameraTile key={`${cam.id}-${cam.rev}`} camera={cam} focused={big} hidden={!visible.has(cam.id)}
                sharp={big || (visible.has(cam.id) && sharpGrid)} compact={columns >= 5 && !big}
                onToggleFocus={() => onFocus(big ? null : cam.id)} onRename={setRenaming} act={act} readOnly={readOnly} />
            );
          })}
        </div>
      </div>
      <GridControls hd={hd} onHd={shown.length <= HD_MAX ? () => setHd(!hd) : undefined} readOnly={readOnly} layout={layout} page={current} pages={pages} focused={!!focused} shown={shown} onPage={setPage}
        onLayout={(n) => { setLayout(n); setPage(0); onFocus(null); }} onBack={() => onFocus(null)} />
      {areaEdit !== null && <AreaDialog area={areaEdit} cameras={cameras} onSaved={setArea} onClose={() => setAreaEdit(null)} act={act} />}
      {renaming && <NameDialog camera={renaming} areas={areas} onClose={() => setRenaming(null)} act={act} />}
    </div>
  );
}
