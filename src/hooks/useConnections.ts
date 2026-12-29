import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { ConnectionStatus } from "@/types/apple";
import { useVisiblePolling } from "./useVisiblePolling";

const EVERY = 5 * 60_000;
const CACHE = "family-planner-connections";

/** Kept on the device: without a connection the app still has to know that events belong to Apple. */
function readCache(familyId: string | null): ConnectionStatus | null {
  try {
    const stored = JSON.parse(localStorage.getItem(CACHE) ?? "null");
    return stored && stored.familyId === familyId ? stored.status : null;
  } catch {
    return null;
  }
}

/** Which services the family has connected. Unknown until the server answered once. */
export function useConnections(familyId: string | null) {
  const [status, setStatus] = useState(() => readCache(familyId));
  useEffect(() => { setStatus(readCache(familyId)); }, [familyId]);

  const refresh = useCallback(async () => {
    if (!familyId) return;
    try {
      const next = await api<ConnectionStatus>(familyId, "GET", "/connections");
      setStatus((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      localStorage.setItem(CACHE, JSON.stringify({ familyId, status: next }));
    } catch (e) {
      console.warn("[connections]", e);
    }
  }, [familyId]);
  useVisiblePolling(refresh, EVERY, !!familyId);

  return { bring: status?.bring ?? null, apple: status?.apple ?? null, ai: status?.ai ?? null, refresh };
}
