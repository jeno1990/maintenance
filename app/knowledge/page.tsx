"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { CategoryIcon } from "@/components/features/knowledge/category-icon";
import { KnowledgeEntryCard } from "@/components/features/knowledge/entry-card";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useRepos } from "@/lib/api";
import type { KnowledgeCategory, KnowledgeEntry } from "@/lib/api/types";

type CategoryWithCount = KnowledgeCategory & { entryCount?: number };

export default function KnowledgePage() {
  const repos = useRepos();
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [globalResults, setGlobalResults] = useState<KnowledgeEntry[]>([]);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    repos.knowledge.listCategories().then(setCategories);
  }, [repos]);

  const handleSearch = async (q: string) => {
    setQuery(q);
    if (!q.trim()) {
      setGlobalResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const results = await repos.knowledge.listEntries({ query: q });
    setGlobalResults(results);
    setSearching(false);
  };

  const categoryName = (categoryId: string) =>
    categories.find((c) => c.id === categoryId)?.name ?? "";

  return (
    <AppShell title="Knowledge Library">
      <p className="mb-4 text-sm text-slate-600">
        Quick reference for paint, locks, vendors, and specs — organized by topic,
        not by room number.
      </p>

      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <Input
          className="pl-10"
          placeholder="Search everything — room 302, plumbing, SW 7008..."
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
        />
      </div>

      {query.trim() ? (
        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-500">
            {searching
              ? "Searching..."
              : `${globalResults.length} result${globalResults.length !== 1 ? "s" : ""}`}
          </p>
          {globalResults.length === 0 && !searching ? (
            <p className="py-8 text-center text-slate-500">
              No matches. Try a room number, vendor name, or paint code.
            </p>
          ) : (
            <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
              {globalResults.map((entry) => (
                <KnowledgeEntryCard
                  key={entry.id}
                  entry={entry}
                  categoryName={categoryName(entry.categoryId)}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link key={cat.id} href={`/knowledge/${cat.slug}`}>
              <Card className="h-full transition-colors hover:border-teal-300 active:bg-slate-50">
                <CardContent className="flex h-full flex-col p-4">
                  <div className="mb-3 flex items-start justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100">
                      <CategoryIcon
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
                  {"entryCount" in cat && cat.entryCount !== undefined && (
                    <p className="mt-3 text-xs font-medium text-teal-700">
                      {cat.entryCount} entries
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
