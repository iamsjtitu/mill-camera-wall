import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import "@/App.css";
import { api } from "@/api";
import LockScreen from "@/components/nvr/LockScreen";
import Dashboard from "@/components/nvr/Dashboard";
import ViewOnly from "@/components/nvr/ViewOnly";
import AppFooter from "@/components/nvr/AppFooter";

function App() {
  const [auth, setAuth] = useState(null);
  const [askPassword, setAskPassword] = useState(false);

  useEffect(() => {
    api.status().then(setAuth);
  }, []);

  const lock = async () => {
    await api.lock();
    setAuth({ unlocked: false, hasPassword: true });
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
      <div className="min-h-0 flex-1">
        {auth && (auth.unlocked
          ? <Dashboard onLock={lock} />
          : auth.viewOnly && !askPassword
            ? <ViewOnly onUnlock={() => setAskPassword(true)} />
            : <LockScreen isSetup={!auth.hasPassword} onBack={auth.viewOnly ? () => setAskPassword(false) : undefined}
                onUnlocked={() => setAuth({ unlocked: true, hasPassword: true })} />)}
      </div>
      <AppFooter />
      <Toaster theme="dark" position="top-center" richColors />
    </div>
  );
}

export default App;
