"use client";

import Link from "next/link";
import {
  BarChart3,
  Camera,
  Download,
  Settings,
  Wifi,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { useOffline } from "@/lib/hooks/useOffline";
import { isSupabaseConfigured } from "@/lib/supabase/client";

const links = [
  {
    href: "/more/add-item",
    label: "Add Item (AI Photo)",
    description: "Snap a photo to auto-fill item details",
    icon: Camera,
  },
  {
    href: "/more/analytics",
    label: "Analytics & Export",
    description: "Usage stats and CSV export",
    icon: BarChart3,
  },
];

export default function MorePage() {
  const { isOnline, pendingCount, syncing, manualSync } = useOffline();

  return (
    <AppShell title="More">
      <Card className="mb-4">
        <CardContent className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <Wifi
              className={`h-5 w-5 ${isOnline ? "text-emerald-600" : "text-red-500"}`}
            />
            <div>
              <p className="font-semibold">
                {isOnline ? "Online" : "Offline"}
              </p>
              <p className="text-sm text-slate-500">
                {pendingCount} pending sync
              </p>
            </div>
          </div>
          {pendingCount > 0 && isOnline && (
            <button
              onClick={manualSync}
              disabled={syncing}
              className="text-sm font-medium text-teal-700"
            >
              {syncing ? "Syncing..." : "Sync now"}
            </button>
          )}
        </CardContent>
      </Card>

      <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
        {links.map(({ href, label, description, icon: Icon }) => (
          <Link key={href} href={href}>
            <Card className="active:bg-slate-50">
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100">
                  <Icon className="h-6 w-6 text-teal-700" />
                </div>
                <div>
                  <p className="font-semibold">{label}</p>
                  <p className="text-sm text-slate-500">{description}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card className="mt-6">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Settings className="h-5 w-5 text-slate-400" />
            <div>
              <p className="font-semibold">Backend</p>
              <p className="text-sm text-slate-500">
                {isSupabaseConfigured()
                  ? "Supabase connected"
                  : "Mock data (local)"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <p className="mt-8 text-center text-xs text-slate-400">
        FrontlineOps v0.1 · Maintenance MVP
      </p>
    </AppShell>
  );
}
