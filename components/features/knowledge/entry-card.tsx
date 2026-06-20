import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { KnowledgeEntry } from "@/lib/api/types";

export function KnowledgeEntryCard({
  entry,
  categoryName,
}: {
  entry: KnowledgeEntry;
  categoryName?: string;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold text-slate-900">{entry.title}</p>
          {categoryName && (
            <Badge variant="secondary" className="shrink-0 text-xs">
              {categoryName}
            </Badge>
          )}
        </div>
        <p className="mt-2 text-lg font-medium text-teal-800">{entry.value}</p>
        {entry.details && (
          <p className="mt-1 text-sm text-slate-600">{entry.details}</p>
        )}
        {entry.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {entry.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
              >
                {tag.replace(/-/g, " ")}
              </span>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
