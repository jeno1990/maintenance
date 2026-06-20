"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRepos } from "@/lib/api";
import type { InventoryAdjustment, Item } from "@/lib/api/types";
import { formatRelativeTime } from "@/lib/utils";

export default function AnalyticsPage() {
  const repos = useRepos();
  const [items, setItems] = useState<Item[]>([]);
  const [adjustments, setAdjustments] = useState<InventoryAdjustment[]>([]);

  useEffect(() => {
    Promise.all([
      repos.inventory.listItems(),
      repos.inventory.listAdjustments(),
    ]).then(([itemsData, adjData]) => {
      setItems(itemsData);
      setAdjustments(adjData);
    });
  }, [repos]);

  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recentAdjustments = adjustments.filter(
    (a) => new Date(a.createdAt).getTime() > weekAgo
  );

  const usageByItem = items
    .map((item) => {
      const used = recentAdjustments
        .filter((a) => a.itemId === item.id && a.delta < 0)
        .reduce((sum, a) => sum + Math.abs(a.delta), 0);
      return { item, used };
    })
    .filter((u) => u.used > 0)
    .sort((a, b) => b.used - a.used);

  const exportCsv = () => {
    const rows = [
      ["Item", "Barcode", "Quantity", "Used This Week"],
      ...items.map((item) => {
        const used =
          usageByItem.find((u) => u.item.id === item.id)?.used ?? 0;
        return [item.name, item.barcode, item.quantity, used];
      }),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `frontlineops-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title="Analytics"
      action={
        <Button size="sm" variant="outline" onClick={exportCsv}>
          <Download className="h-4 w-4" />
          CSV
        </Button>
      }
    >
      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="text-base">This Week</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-3xl font-bold text-teal-700">
                {recentAdjustments.length}
              </p>
              <p className="text-sm text-slate-500">Adjustments</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-teal-700">
                {recentAdjustments
                  .filter((a) => a.delta < 0)
                  .reduce((s, a) => s + Math.abs(a.delta), 0)}
              </p>
              <p className="text-sm text-slate-500">Items consumed</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <p className="mb-3 font-semibold">Top usage</p>
      <div className="space-y-2">
        {usageByItem.length === 0 ? (
          <p className="text-sm text-slate-500">No usage this week</p>
        ) : (
          usageByItem.map(({ item, used }) => (
            <Card key={item.id}>
              <CardContent className="flex items-center justify-between p-3">
                <div>
                  <p className="font-medium">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.manufacturer}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-red-600">-{used}</p>
                  <p className="text-xs text-slate-400">this week</p>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <p className="mb-3 mt-6 font-semibold">Recent activity</p>
      <div className="space-y-2">
        {adjustments.slice(0, 10).map((adj) => {
          const item = items.find((i) => i.id === adj.itemId);
          return (
            <div
              key={adj.id}
              className="flex justify-between border-b border-slate-100 py-2 text-sm"
            >
              <span>
                {item?.name ?? "Unknown"} ({adj.delta > 0 ? "+" : ""}
                {adj.delta})
              </span>
              <span className="text-slate-400">
                {formatRelativeTime(adj.createdAt)}
              </span>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
