"use client";

import { CloudOff, RefreshCw } from "lucide-react";
import { useOffline } from "@/lib/hooks/useOffline";
import { Button } from "@/components/ui/button";

export function OfflineBanner() {
  const { isOnline, pendingCount, syncing, manualSync } = useOffline();

  if (isOnline && pendingCount === 0) return null;

  return (
    <div
      className={`flex items-center justify-between gap-3 px-4 py-2 text-sm font-medium ${
        isOnline
          ? "bg-amber-50 text-amber-900"
          : "bg-red-50 text-red-900"
      }`}
    >
      <div className="flex items-center gap-2">
        <CloudOff className="h-4 w-4 shrink-0" />
        <span>
          {!isOnline
            ? `Offline — ${pendingCount} change${pendingCount !== 1 ? "s" : ""} queued`
            : `${pendingCount} change${pendingCount !== 1 ? "s" : ""} pending sync`}
        </span>
      </div>
      {isOnline && pendingCount > 0 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={manualSync}
          disabled={syncing}
          className="h-8 px-2"
        >
          <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
        </Button>
      )}
    </div>
  );
}
