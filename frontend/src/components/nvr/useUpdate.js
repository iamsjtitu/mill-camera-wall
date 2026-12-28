import { useEffect, useState } from "react";
import { api } from "@/api";

export function useUpdate() {
  const [update, setUpdate] = useState(null);
  useEffect(() => {
    const unsubscribe = api.onUpdate(setUpdate);
    api.updateStatus().then(setUpdate).catch(() => {});
    return unsubscribe;
  }, []);
  return update;
}
