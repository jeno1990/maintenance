"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Search } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { CategoryIcon } from "@/components/features/knowledge/category-icon";
import { KnowledgeEntryCard } from "@/components/features/knowledge/entry-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRepos } from "@/lib/api";
import type { KnowledgeCategory, KnowledgeEntry } from "@/lib/api/types";

const categoryPlaceholders: Record<string, string> = {
  "paint-finishes": "Search area type — guest room ceiling, lobby tiles...",
  "locks-keys": "Search room number, wing, or key code — e.g. 302, L-1302",
  vendors: "Search trade — plumbing, HVAC, emergency...",
  "hvac-mechanical": "Search filter, unit, or pump model...",
  plumbing: "Search fixture — cartridge, flapper, flush valve...",
  electrical: "Search outlet, breaker, or lighting...",
};

const categoryTagFilters: Record<string, { label: string; tag: string }[]> = {
  "paint-finishes": [
    { label: "Guest rooms", tag: "guest-room" },
    { label: "Corridors", tag: "corridor" },
    { label: "Lobby", tag: "lobby" },
    { label: "Back of house", tag: "back-of-house" },
  ],
  "locks-keys": [
    { label: "Guest rooms", tag: "guest-room" },
    { label: "East wing", tag: "east-wing" },
    { label: "West wing", tag: "west-wing" },
    { label: "Master keys", tag: "master-key" },
    { label: "Restricted", tag: "restricted" },
  ],
  vendors: [
    { label: "Emergency", tag: "emergency" },
    { label: "Plumbing", tag: "plumbing" },
    { label: "HVAC", tag: "hvac" },
    { label: "Electrical", tag: "electrical" },
  ],
};

export default function KnowledgeCategoryPage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const repos = useRepos();
  const [category, setCategory] = useState<KnowledgeCategory | null>(null);
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string | undefined>();

  const load = useCallback(async () => {
    const [cat, results] = await Promise.all([
      repos.knowledge.getCategory(categoryId),
      repos.knowledge.listEntries({
        categoryId,
        query: query || undefined,
        tag: activeTag,
      }),
    ]);
    setCategory(cat);
    setEntries(results);
  }, [repos, categoryId, query, activeTag]);

  useEffect(() => {
    load();
  }, [load]);

  const tagFilters = useMemo(
    () => categoryTagFilters[categoryId] ?? [],
    [categoryId]
  );

  if (!category) {
    return (
      <AppShell title="Knowledge">
        <p className="py-8 text-center text-slate-500">Loading...</p>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={category.name}
      action={
        <Link href="/knowledge">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All
          </Button>
        </Link>
      }
    >
      <div className="mb-4 flex items-start gap-3 rounded-xl bg-teal-50 p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-100">
          <CategoryIcon icon={category.icon} className="h-5 w-5 text-teal-700" />
        </div>
        <p className="text-sm text-teal-900">{category.description}</p>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <Input
          className="pl-10"
          placeholder={
            categoryPlaceholders[categoryId] ?? "Search this category..."
          }
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {tagFilters.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          <Button
            variant={!activeTag ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTag(undefined)}
          >
            All
          </Button>
          {tagFilters.map(({ label, tag }) => (
            <Button
              key={tag}
              variant={activeTag === tag ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTag(activeTag === tag ? undefined : tag)}
            >
              {label}
            </Button>
          ))}
        </div>
      )}

      {categoryId === "locks-keys" && !query && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Tip: type a room number (e.g. <strong>302</strong>) to find its key
          number instantly — replaces flipping through the lock book.
        </p>
      )}

      <p className="mb-3 text-sm text-slate-500">
        {entries.length} entr{entries.length !== 1 ? "ies" : "y"}
      </p>

      <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
        {entries.length === 0 ? (
          <p className="py-8 text-center text-slate-500 md:col-span-2">
            No entries match your search.
          </p>
        ) : (
          entries.map((entry) => (
            <KnowledgeEntryCard key={entry.id} entry={entry} />
          ))
        )}
      </div>
    </AppShell>
  );
}
