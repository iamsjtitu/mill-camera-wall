export default function CameraChecklist({ cameras, picked, onPick }) {
  const toggle = (id) => onPick(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  return (
    <ul className="max-h-60 overflow-y-auto border" data-testid="area-camera-list">
      {cameras.map((c) => (
        <li key={c.id}>
          <label className="flex items-center gap-3 px-3 py-1.5 text-sm hover:bg-muted">
            <input type="checkbox" checked={picked.includes(c.id)} onChange={() => toggle(c.id)} data-testid={`area-camera-${c.id}`} />
            <span className="truncate">{c.name}</span>
            {c.zone && <span className="ml-auto text-xs text-muted-foreground">{c.zone}</span>}
          </label>
        </li>
      ))}
    </ul>
  );
}
