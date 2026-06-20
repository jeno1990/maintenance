"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useRepos } from "@/lib/api";
import type { Note, User } from "@/lib/api/types";
import { formatRelativeTime } from "@/lib/utils";

export default function NotesPage() {
  const repos = useRepos();
  const [notes, setNotes] = useState<Note[]>([]);
  const [reminders, setReminders] = useState<
    Awaited<ReturnType<typeof repos.notes.listReminders>>
  >([]);
  const [users, setUsers] = useState<User[]>([]);
  const [filter, setFilter] = useState<"all" | "handover">("all");

  useEffect(() => {
    Promise.all([
      repos.notes.listNotes(
        filter === "handover" ? { handoverOnly: true } : undefined
      ),
      repos.notes.listReminders(),
      repos.reference.listUsers(),
    ]).then(([notesData, rems, usrs]) => {
      setNotes(notesData);
      setReminders(rems);
      setUsers(usrs);
    });
  }, [repos, filter]);

  const userMap = Object.fromEntries(users.map((u) => [u.id, u.name]));

  return (
    <AppShell
      title="Notes"
      action={
        <Link href="/notes/new">
          <Button size="sm">
            <Plus className="h-5 w-5" />
            New
          </Button>
        </Link>
      }
    >
      {reminders.length > 0 && (
        <Card className="mb-4 border-amber-200 bg-amber-50">
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase text-amber-800">
              Reminder
            </p>
            <p className="font-semibold">{reminders[0].title}</p>
            <p className="text-sm text-amber-900">{reminders[0].body}</p>
          </CardContent>
        </Card>
      )}

      <div className="mb-4 flex gap-2">
        <Button
          variant={filter === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("all")}
        >
          All
        </Button>
        <Button
          variant={filter === "handover" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("handover")}
        >
          Handovers
        </Button>
      </div>

      <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
        {notes.map((note) => (
          <Card key={note.id}>
            <CardContent className="p-4">
              <p className="text-slate-800">{note.body}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500">
                  {userMap[note.authorId]} · {formatRelativeTime(note.createdAt)}
                </span>
                {note.targetUserId && (
                  <Badge variant="default">@{userMap[note.targetUserId]}</Badge>
                )}
                {note.isHandover && (
                  <Badge variant="warning">Handover</Badge>
                )}
                {note.entityType && (
                  <Badge variant="secondary">
                    {note.entityType}: {note.entityId?.slice(0, 8)}
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
