"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, ScanLine, Search } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useRepos } from "@/lib/api";
import type { Department, Item, Location } from "@/lib/api/types";

export default function InventoryPage() {
  const repos = useRepos();
  const [items, setItems] = useState<Item[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      repos.inventory.listItems(),
      repos.reference.listDepartments(),
      repos.reference.listLocations(),
    ]).then(([itemsData, depts, locs]) => {
      setItems(itemsData);
      setDepartments(depts);
      setLocations(locs);
      setLoading(false);
    });
  }, [repos]);

  const deptMap = Object.fromEntries(departments.map((d) => [d.id, d.name]));
  const locMap = Object.fromEntries(locations.map((l) => [l.id, l.name]));

  const filtered = items.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.barcode.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell
      title="Inventory"
      action={
        <Link href="/inventory/scan">
          <Button size="sm">
            <ScanLine className="h-5 w-5" />
            Scan
          </Button>
        </Link>
      }
    >
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <Input
          className="pl-10"
          placeholder="Search items or barcodes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="text-center text-slate-500 py-8">Loading inventory...</p>
      ) : filtered.length === 0 ? (
        <p className="text-center text-slate-500 py-8">No items found</p>
      ) : (
        <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0 lg:grid-cols-3">
          {filtered.map((item) => (
            <Link key={item.id} href={`/inventory/${item.id}`}>
              <Card className="transition-colors active:bg-slate-50">
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 truncate">
                      {item.name}
                    </p>
                    <p className="text-sm text-slate-500">{item.barcode}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant="secondary">
                        {deptMap[item.departmentId] ?? "—"}
                      </Badge>
                      <Badge variant="secondary">
                        {locMap[item.locationId] ?? "—"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-3xl font-bold text-teal-700">
                      {item.quantity}
                    </span>
                    <span className="text-xs text-slate-500">in stock</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Link href="/inventory/scan">
          <Button variant="outline" className="w-full h-14">
            <ScanLine className="mr-2 h-5 w-5" />
            Quick Scan
          </Button>
        </Link>
        <Link href="/more/add-item">
          <Button variant="secondary" className="w-full h-14">
            <Plus className="mr-2 h-5 w-5" />
            Add Item
          </Button>
        </Link>
      </div>
    </AppShell>
  );
}
