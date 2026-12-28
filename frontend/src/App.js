import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import "@/App.css";
import { api } from "@/api";
import LockScreen from "@/components/nvr/LockScreen";
import Dashboard from "@/components/nvr/Dashboard";

function App() {
  const [auth, setAuth] = useState(null);

  useEffect(() => {
    api.status().then(setAuth);
  }, []);

  const lock = async () => {
    await api.lock();
    setAuth({ unlocked: false, hasPassword: true });
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-background text-foreground">
      {auth && (auth.unlocked
        ? <Dashboard onLock={lock} />
        : <LockScreen isSetup={!auth.hasPassword} onUnlocked={() => setAuth({ unlocked: true, hasPassword: true })} />)}
      <Toaster theme="dark" position="top-center" richColors />
    </div>
  );
}

export default App;
