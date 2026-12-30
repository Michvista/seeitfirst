"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "@/components/Session";
import type { VisitView } from "@/lib/view";

// While someone is at the flat, checks arrive within seconds. Otherwise a slower look is enough.
const FAST = 3_000;
const SLOW = 15_000;

export function useVisit(id: string) {
  const { api } = useSession();
  const [visit, setVisit] = useState<VisitView>();
  const [error, setError] = useState<string>();

  const refresh = useCallback(
    () =>
      api<VisitView>(`/api/visits/${id}`).then(
        (v) => {
          setVisit(v);
          setError(undefined);
        },
        (e: Error) => setError(e.message),
      ),
    [api, id],
  );

  const status = visit?.status;
  const settling = [visit?.payout, visit?.refund].some((state) => state && state !== "completed");
  useEffect(() => {
    void refresh();
    if ((status === "closed" || status === "cancelled") && !settling) return;
    const every = status === "at_flat" || settling ? FAST : SLOW;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, every);
    return () => clearInterval(timer);
  }, [refresh, status, settling]);

  const act = useCallback(
    async (action: string, body: unknown = {}) => {
      await api(`/api/visits/${id}/${action}`, { body });
      await refresh();
    },
    [api, id, refresh],
  );

  return { visit, error, refresh, act };
}

export type Act = ReturnType<typeof useVisit>["act"];
