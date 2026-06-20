import {
  Droplets,
  KeyRound,
  Paintbrush,
  Truck,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { KnowledgeCategory } from "@/lib/api/types";

const iconMap: Record<KnowledgeCategory["icon"], LucideIcon> = {
  paint: Paintbrush,
  key: KeyRound,
  truck: Truck,
  wind: Wind,
  droplets: Droplets,
  zap: Zap,
  wrench: Wrench,
};

export function CategoryIcon({
  icon,
  className,
}: {
  icon: KnowledgeCategory["icon"];
  className?: string;
}) {
  const Icon = iconMap[icon] ?? Wrench;
  return <Icon className={className} />;
}
