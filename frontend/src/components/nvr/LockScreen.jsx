import { useState } from "react";
import { Cctv } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LockScreen({ isSetup, onUnlocked, onBack }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (isSetup && password !== confirm) return toast.error("Dono password same nahi hain");
    setBusy(true);
    try {
      await (isSetup ? api.setup(password) : api.unlock(password));
      onUnlocked();
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full items-center px-6 sm:px-24" data-testid="lock-screen">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4">
        <Cctv className="h-10 w-10 text-primary" />
        <h1 className="text-4xl font-bold tracking-tight">Mill Camera</h1>
        <p className="text-sm text-muted-foreground">
          {isSetup ? "Pehli baar: software ke liye apna password banayein. Ise likh kar rakhein." : "Camera dekhne ke liye password dalein."}
        </p>
        <Input type="password" autoFocus placeholder="Password" value={password}
          onChange={(e) => setPassword(e.target.value)} data-testid="lock-password-input" />
        {isSetup && (
          <Input type="password" placeholder="Password dobara" value={confirm}
            onChange={(e) => setConfirm(e.target.value)} data-testid="lock-confirm-input" />
        )}
        <Button type="submit" className="w-full" disabled={busy || !password} data-testid="lock-submit-button">
          {isSetup ? "Password banayein" : "Kholein"}
        </Button>
        {onBack && (
          <Button type="button" variant="ghost" className="w-full" onClick={onBack} data-testid="lock-back-button">Camera screen par wapas</Button>
        )}
        {api.isDemo && <p className="font-mono text-xs text-amber-400" data-testid="lock-demo-hint">Demo password: 1234</p>}
      </form>
    </div>
  );
}
