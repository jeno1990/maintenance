"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Search } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { InventoryCategoryIcon } from "@/components/features/inventory/category-icon";
import { InventoryItemCard } from "@/components/features/inventory/item-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRepos } from "@/lib/api";
import type {
  InventoryCategory,
  InventorySubcategory,
  Item,
  Location,
} from "@/lib/api/types";

export default function InventoryCategoryPage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const repos = useRepos();
  const [category, setCategory] = useState<InventoryCategory | null>(null);
  const [subcategories, setSubcategories] = useState<InventorySubcategory[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [query, setQuery] = useState("");
  const [activeSubcategory, setActiveSubcategory] = useState<
    string | undefined
  >();

  const load = useCallback(async () => {
    const [cat, subs, locs, itemList] = await Promise.all([
      repos.inventory.getCategory(categoryId),
      repos.inventory.listSubcategories(categoryId),
      repos.reference.listLocations(),
      repos.inventory.listItems({
        categoryId,
        subcategoryId: activeSubcategory,
        query: query || undefined,
      }),
    ]);
    setCategory(cat);
    setSubcategories(subs);
    setLocations(locs);
    setItems(itemList);
  }, [repos, categoryId, activeSubcategory, query]);

  useEffect(() => {
    load();
  }, [load]);

  const locMap = useMemo(
    () => Object.fromEntries(locations.map((l) => [l.id, l.name])),
    [locations]
  );
  const subMap = useMemo(
    () => Object.fromEntries(subcategories.map((s) => [s.id, s.name])),
    [subcategories]
  );

  if (!category) {
    return (
      <AppShell title="Store">
        <p className="py-8 text-center text-slate-500">Loading...</p>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={category.name}
      action={
        <Link href="/inventory">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All
          </Button>
        </Link>
      }
    >
      <div className="mb-4 flex items-start gap-3 rounded-xl bg-teal-50 p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-100">
          <InventoryCategoryIcon
            icon={category.icon}
            className="h-5 w-5 text-teal-700"
          />
        </div>
        <p className="text-sm text-teal-900">{category.description}</p>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <Input
          className="pl-10"
          placeholder={`Search in ${category.name}...`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {subcategories.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          <Button
            variant={!activeSubcategory ? "default" : "outline"}
            size="sm"
            className="min-h-10"
            onClick={() => setActiveSubcategory(undefined)}
          >
            All
          </Button>
          {subcategories.map((sub) => (
            <Button
              key={sub.id}
              variant={activeSubcategory === sub.id ? "default" : "outline"}
              size="sm"
              className="min-h-10"
              onClick={() =>
                setActiveSubcategory(
                  activeSubcategory === sub.id ? undefined : sub.id
                )
              }
            >
              {sub.name}
            </Button>
          ))}
        </div>
      )}

      <p className="mb-3 text-sm text-slate-500">
        {items.length} item{items.length !== 1 ? "s" : ""}
        {activeSubcategory && subMap[activeSubcategory]
          ? ` · ${subMap[activeSubcategory]}`
          : ""}
      </p>

      <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
        {items.length === 0 ? (
          <p className="py-8 text-center text-slate-500 md:col-span-2">
            No items in this section yet.
          </p>
        ) : (
          items.map((item) => (
            <InventoryItemCard
              key={item.id}
              item={item}
              subcategoryName={subMap[item.subcategoryId]}
              locationName={locMap[item.locationId]}
            />
          ))
        )}
      </div>
    </AppShell>
  );
}
