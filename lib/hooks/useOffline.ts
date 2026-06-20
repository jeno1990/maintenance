"use client";

import { useCallback, useEffect, useState } from "react";
import { useRepos } from "../api";
import { listPendingActions } from "../offline/queue";
import { syncPendingActions } from "../offline/sync";

export function useOffline() {
  const repos = useRepos();
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const refreshPending = useCallback(async () => {
    const actions = await listPendingActions();
    setPendingCount(actions.length);
  }, []);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    refreshPending();
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [refreshPending]);

  useEffect(() => {
    if (isOnline && pendingCount > 0) {
      setSyncing(true);
      syncPendingActions(repos)
        .then(() => refreshPending())
        .finally(() => setSyncing(false));
    }
  }, [isOnline, pendingCount, repos, refreshPending]);

  const manualSync = useCallback(async () => {
    setSyncing(true);
    try {
      await syncPendingActions(repos);
      await refreshPending();
    } finally {
      setSyncing(false);
    }
  }, [repos, refreshPending]);

  return { isOnline, pendingCount, syncing, refreshPending, manualSync };
}
