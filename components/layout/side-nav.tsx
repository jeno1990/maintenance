"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ClipboardList,
  MoreHorizontal,
  Package,
  StickyNote,
} from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/inventory", label: "Inventory", icon: Package },
  { href: "/tasks", label: "Tasks", icon: ClipboardList },
  { href: "/notes", label: "Notes", icon: StickyNote },
  { href: "/knowledge", label: "Knowledge", icon: BookOpen },
  { href: "/more", label: "More", icon: MoreHorizontal },
];

export function SideNav() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-slate-200 md:bg-white">
      <div className="border-b border-slate-200 px-6 py-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
          FrontlineOps
        </p>
        <p className="mt-1 text-sm text-slate-500">Maintenance CMMS</p>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-4">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                active
                  ? "bg-teal-50 text-teal-800"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <Icon className={cn("h-5 w-5", active && "stroke-[2.5]")} />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-slate-200 p-4">
        <p className="text-xs text-slate-400">v0.1 · Maintenance MVP</p>
      </div>
    </aside>
  );
}
