"use client";

import { useEffect, useState } from "react";
import { ScanLine, Search } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { BarcodeScanner } from "@/components/features/barcode-scanner";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useRepos } from "@/lib/api";
import type { KnowledgeEntry } from "@/lib/api/types";

export default function KnowledgePage() {
  const repos = useRepos();
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [query, setQuery] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);

  const search = async (q: string) => {
    setQuery(q);
    const results = await repos.knowledge.listEntries(q);
    setEntries(results);
  };

  useEffect(() => {
    repos.knowledge.listEntries().then(setEntries);
  }, [repos]);

  const handleScan = async (barcode: string) => {
    const results = await repos.knowledge.searchByBarcode(barcode);
    setEntries(results);
    setQuery(barcode);
  };

  return (
    <AppShell
      title="Knowledge"
      action={
        <button
          onClick={() => setScannerOpen(true)}
          className="flex h-10 items-center gap-1 rounded-xl bg-teal-600 px-3 text-sm font-semibold text-white"
        >
          <ScanLine className="h-4 w-4" />
          Scan
        </button>
      }
    >
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <Input
          className="pl-10"
          placeholder="Search paint codes, filters..."
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>

      <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0 lg:grid-cols-3">
        {entries.length === 0 ? (
          <p className="py-8 text-center text-slate-500">
            No knowledge entries found
          </p>
        ) : (
          entries.map((entry) => (
            <Card key={entry.id}>
              <CardContent className="p-4">
                <p className="font-semibold text-slate-900">{entry.title}</p>
                <p className="mt-1 text-lg text-teal-800">{entry.value}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {entry.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <BarcodeScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleScan}
      />
    </AppShell>
  );
}
