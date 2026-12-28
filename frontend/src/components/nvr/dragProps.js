import { api } from "@/api";

const TYPE = "application/x-camera";
const mark = (el, on) => (on ? el.setAttribute("data-drop", "") : el.removeAttribute("data-drop"));

// Dragging one camera onto another swaps their places.
export const dragProps = (id, act) => ({
  draggable: true,
  onDragStart: (e) => e.dataTransfer.setData(TYPE, id),
  onDragOver: (e) => {
    if (!e.dataTransfer.types.includes(TYPE)) return;
    e.preventDefault();
    mark(e.currentTarget, true);
  },
  onDragLeave: (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) mark(e.currentTarget, false);
  },
  onDrop: (e) => {
    e.preventDefault();
    mark(e.currentTarget, false);
    const from = e.dataTransfer.getData(TYPE);
    if (from && from !== id) act(() => api.swapCameras(from, id));
  },
});
