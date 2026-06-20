import {
  Droplets,
  Hammer,
  Paintbrush,
  Sofa,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { InventoryCategory } from "@/lib/api/types";

const iconMap: Record<InventoryCategory["icon"], LucideIcon> = {
  zap: Zap,
  droplets: Droplets,
  paintbrush: Paintbrush,
  wind: Wind,
  sofa: Sofa,
  wrench: Wrench,
  hammer: Hammer,
};

export function InventoryCategoryIcon({
  icon,
  className,
}: {
  icon: InventoryCategory["icon"];
  className?: string;
}) {
  const Icon = iconMap[icon] ?? Wrench;
  return <Icon className={className} />;
}
