import { useUpdate } from "./useUpdate";

export default function AppFooter() {
  const update = useUpdate();
  return (
    <footer className="relative flex shrink-0 items-center justify-center border-t bg-card px-3 py-1">
      <span className="rounded-full border border-primary/50 bg-background px-3 py-0.5 text-[11px] text-muted-foreground" data-testid="developer-credit">
        Design &amp; Developed By <b className="text-foreground">9x.Design</b> | +9175879 22222
      </span>
      {update && (
        <span className="absolute right-3 font-mono text-[11px] text-muted-foreground" data-testid="app-version">v{update.version}</span>
      )}
    </footer>
  );
}
