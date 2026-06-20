import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Item } from "@/lib/api/types";

export function InventoryItemCard({
  item,
  subcategoryName,
  locationName,
  lowStockThreshold = 5,
}: {
  item: Item;
  subcategoryName?: string;
  locationName?: string;
  lowStockThreshold?: number;
}) {
  const lowStock = item.quantity <= lowStockThreshold;

  return (
    <Link href={`/inventory/${item.id}`}>
      <Card
        className={`h-full transition-colors active:bg-slate-50 ${
          lowStock ? "border-amber-300" : ""
        }`}
      >
        <CardContent className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-900 truncate">{item.name}</p>
            <p className="text-sm text-slate-500">{item.manufacturer}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {subcategoryName && (
                <Badge variant="secondary">{subcategoryName}</Badge>
              )}
              {locationName && (
                <Badge variant="secondary">{locationName}</Badge>
              )}
              {lowStock && <Badge variant="warning">Low stock</Badge>}
            </div>
          </div>
          <div className="flex flex-col items-center gap-1 shrink-0">
            <span
              className={`text-3xl font-bold ${
                lowStock ? "text-amber-600" : "text-teal-700"
              }`}
            >
              {item.quantity}
            </span>
            <span className="text-xs text-slate-500">in stock</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
