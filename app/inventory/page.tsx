"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Plus, ScanLine, Search } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { InventoryCategoryIcon } from "@/components/features/inventory/category-icon";
import { InventoryItemCard } from "@/components/features/inventory/item-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useRepos } from "@/lib/api";
import type { InventoryCategory, Item, Location } from "@/lib/api/types";

type CategoryWithCount = InventoryCategory & { itemCount: number };

export default function InventoryPage() {
  const repos = useRepos();
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [searchResults, setSearchResults] = useState<Item[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      repos.inventory.listCategories(),
      repos.reference.listLocations(),
    ]).then(([cats, locs]) => {
      setCategories(cats);
      setLocations(locs);
      setLoading(false);
    });
  }, [repos]);

  const handleSearch = async (q: string) => {
    setQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    const results = await repos.inventory.listItems({ query: q });
    setSearchResults(results);
  };

  const locMap = Object.fromEntries(locations.map((l) => [l.id, l.name]));
  const totalItems = categories.reduce((sum, c) => sum + c.itemCount, 0);

  return (
    <AppShell
      title="Store"
      action={
        <Link href="/inventory/scan">
          <Button size="sm">
            <ScanLine className="h-5 w-5" />
            Scan
          </Button>
        </Link>
      }
    >
      <p className="mb-4 text-sm text-slate-600">
        Pick a section first — Electrical, Plumbing, Paint, and more.{" "}
        {totalItems} items total.
      </p>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <Input
          className="pl-10"
          placeholder="Know the name? Search all sections..."
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
        />
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <Link href="/inventory/scan">
          <Button variant="outline" className="h-14 w-full">
            <ScanLine className="mr-2 h-5 w-5" />
            Quick Scan
          </Button>
        </Link>
        <Link href="/more/add-item">
          <Button variant="secondary" className="h-14 w-full">
            <Plus className="mr-2 h-5 w-5" />
            Add Item
          </Button>
        </Link>
      </div>

      {query.trim() ? (
        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-500">
            {searchResults.length} result{searchResults.length !== 1 ? "s" : ""}
          </p>
          {searchResults.length === 0 ? (
            <p className="py-6 text-center text-slate-500">
              No items found. Try a different name or scan the barcode.
            </p>
          ) : (
            <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
              {searchResults.map((item) => (
                <InventoryItemCard
                  key={item.id}
                  item={item}
                  locationName={locMap[item.locationId]}
                />
              ))}
            </div>
          )}
        </div>
      ) : loading ? (
        <p className="py-8 text-center text-slate-500">Loading...</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link key={cat.id} href={`/inventory/cat/${cat.slug}`}>
              <Card className="h-full transition-colors hover:border-teal-300 active:bg-slate-50">
                <CardContent className="flex h-full flex-col p-4">
                  <div className="mb-3 flex items-start justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100">
                      <InventoryCategoryIcon
                        icon={cat.icon}
                        className="h-6 w-6 text-teal-700"
                      />
                    </div>
                    <ChevronRight className="h-5 w-5 text-slate-300" />
                  </div>
                  <p className="font-semibold text-slate-900">{cat.name}</p>
                  <p className="mt-1 flex-1 text-sm text-slate-500">
                    {cat.description}
                  </p>
                  <p className="mt-3 text-xs font-medium text-teal-700">
                    {cat.itemCount} item{cat.itemCount !== 1 ? "s" : ""}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
