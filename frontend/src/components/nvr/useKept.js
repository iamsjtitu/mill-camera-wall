import { useRef } from "react";
import { api } from "@/api";
import { isTv } from "./isTv";

// Cameras stay connected after they were first shown. Browsers over the internet keep only the
// most recent few to spare the mill's upload, and a TV can play just one.
const LIMIT = isTv ? 0 : api.isRemote ? 9 : Infinity;

export function useKept(visible) {
  const recent = useRef([]);
  recent.current = [...visible, ...recent.current.filter((id) => !visible.includes(id))]
    .slice(0, Math.max(LIMIT, visible.length));
  return new Set(recent.current);
}
