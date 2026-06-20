"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Check, History, Minus, Plus } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRepos } from "@/lib/api";
import { useOffline } from "@/lib/hooks/useOffline";
import { queueOrExecute } from "@/lib/offline/sync";
import type {
  Department,
  InventoryAdjustment,
  Item,
  Location,
  User,
} from "@/lib/api/types";
import { formatRelativeTime } from "@/lib/utils";
import { DEFAULT_ITEM_IMAGE } from "@/lib/constants";

export function ItemDetail() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const repos = useRepos();
  const { isOnline, refreshPending } = useOffline();

  const [item, setItem] = useState<Item | null>(null);
  const [adjustments, setAdjustments] = useState<InventoryAdjustment[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [categoryName, setCategoryName] = useState<string>("");
  const [subcategoryName, setSubcategoryName] = useState<string>("");
  const [pendingDelta, setPendingDelta] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const load = useCallback(async () => {
    const [itemData, adjData, depts, locs, userList, me] = await Promise.all([
      repos.inventory.getItem(id),
      repos.inventory.listAdjustments(id),
      repos.reference.listDepartments(),
      repos.reference.listLocations(),
      repos.reference.listUsers(),
      repos.reference.getCurrentUser(),
    ]);
    setItem(itemData);
    setAdjustments(adjData);
    setDepartments(depts);
    setLocations(locs);
    setUsers(userList);
    setCurrentUser(me);
    if (itemData?.categoryId) {
      const [cat, subs] = await Promise.all([
        repos.inventory.getCategory(itemData.categoryId),
        repos.inventory.listSubcategories(itemData.categoryId),
      ]);
      setCategoryName(cat?.name ?? "");
      setSubcategoryName(
        subs.find((s) => s.id === itemData.subcategoryId)?.name ?? ""
      );
    }
  }, [repos, id]);

  useEffect(() => {
    load();
    if (searchParams.get("adjust") === "1") {
      setPendingDelta(-1);
    }
  }, [load, searchParams]);

  const dept = departments.find((d) => d.id === item?.departmentId);
  const loc = locations.find((l) => l.id === item?.locationId);
  const userMap = Object.fromEntries(users.map((u) => [u.id, u.name]));

  const handleConfirm = async () => {
    if (!item || !currentUser || pendingDelta === null) return;
    setConfirming(true);
    try {
      await queueOrExecute(
        isOnline,
        "inventory_adjust",
        {
          itemId: item.id,
          delta: pendingDelta,
          userId: currentUser.id,
        },
        () =>
          repos.inventory.adjustQuantity(
            item.id,
            pendingDelta,
            currentUser.id
          )
      );
      setPendingDelta(null);
      await load();
      await refreshPending();
      router.replace(`/inventory/${id}`);
    } finally {
      setConfirming(false);
    }
  };

  if (!item) {
    return (
      <AppShell title="Item">
        <p className="py-8 text-center text-slate-500">Loading...</p>
      </AppShell>
    );
  }

  return (
    <AppShell title={item.name}>
      <div className="space-y-4 md:grid md:grid-cols-2 md:items-start md:gap-6 md:space-y-0">
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-slate-100 md:sticky md:top-24 md:aspect-[4/3]">
          <Image
            src={item.imageUrl ?? DEFAULT_ITEM_IMAGE}
            alt={item.name}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 400px"
            priority
          />
        </div>

        <div className="space-y-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500">{item.manufacturer}</p>
                <p className="font-mono text-sm text-slate-600">{item.barcode}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {categoryName && <Badge>{categoryName}</Badge>}
                  {subcategoryName && (
                    <Badge variant="secondary">{subcategoryName}</Badge>
                  )}
                  <Badge variant="secondary">{loc?.name}</Badge>
                </div>
              </div>
              <div className="text-center">
                <p className="text-5xl font-bold text-teal-700">
                  {item.quantity + (pendingDelta ?? 0)}
                </p>
                <p className="text-xs text-slate-500">in stock</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {pendingDelta !== null ? (
          <Card className="border-teal-200 bg-teal-50">
            <CardContent className="p-4 text-center">
              <p className="mb-4 text-lg font-semibold">
                {pendingDelta > 0 ? "Add" : "Remove"}{" "}
                {Math.abs(pendingDelta)} unit{Math.abs(pendingDelta) !== 1 ? "s" : ""}?
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => setPendingDelta(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant="success"
                  size="lg"
                  onClick={handleConfirm}
                  disabled={confirming}
                >
                  <Check className="mr-2 h-5 w-5" />
                  Confirm
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:max-w-md">
            <Button
              variant="destructive"
              size="xl"
              className="flex-col gap-1"
              onClick={() => setPendingDelta(-1)}
            >
              <Minus className="h-8 w-8" />
              <span>-1</span>
            </Button>
            <Button
              variant="success"
              size="xl"
              className="flex-col gap-1"
              onClick={() => setPendingDelta(1)}
            >
              <Plus className="h-8 w-8" />
              <span>+1</span>
            </Button>
          </div>
        )}

        <Button
          variant="ghost"
          className="w-full"
          onClick={() => setShowHistory(!showHistory)}
        >
          <History className="mr-2 h-4 w-4" />
          {showHistory ? "Hide" : "Show"} audit trail
        </Button>

        {showHistory && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Adjustment History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {adjustments.length === 0 ? (
                <p className="text-sm text-slate-500">No adjustments yet</p>
              ) : (
                adjustments.map((adj) => (
                  <div
                    key={adj.id}
                    className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0"
                  >
                    <div>
                      <p className="font-medium">
                        {adj.delta > 0 ? "+" : ""}
                        {adj.delta} → {adj.quantityAfter}
                      </p>
                      <p className="text-xs text-slate-500">
                        {userMap[adj.userId]} · {formatRelativeTime(adj.createdAt)}
                      </p>
                      {adj.note && (
                        <p className="text-xs text-slate-400">{adj.note}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        )}
        </div>
      </div>
    </AppShell>
  );
}
