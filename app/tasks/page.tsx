"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useRepos } from "@/lib/api";
import type { Location, Task, User } from "@/lib/api/types";
import { formatRelativeTime } from "@/lib/utils";

const statusVariant: Record<
  Task["status"],
  "default" | "warning" | "success" | "destructive"
> = {
  open: "warning",
  in_progress: "default",
  completed: "success",
  cancelled: "destructive",
};

export default function TasksPage() {
  const repos = useRepos();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [filter, setFilter] = useState<"all" | "open" | "preventive">("all");

  useEffect(() => {
    Promise.all([
      repos.tasks.listTasks(),
      repos.reference.listLocations(),
      repos.reference.listUsers(),
    ]).then(([tasksData, locs, usrs]) => {
      setTasks(tasksData);
      setLocations(locs);
      setUsers(usrs);
    });
  }, [repos]);

  const locMap = Object.fromEntries(locations.map((l) => [l.id, l.name]));
  const userMap = Object.fromEntries(users.map((u) => [u.id, u.name]));

  const filtered = tasks.filter((t) => {
    if (filter === "open") return t.status !== "completed";
    if (filter === "preventive") return t.type === "preventive";
    return true;
  });

  return (
    <AppShell
      title="Tasks"
      action={
        <Link href="/tasks/new">
          <Button size="sm">
            <Plus className="h-5 w-5" />
            New
          </Button>
        </Link>
      }
    >
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {(["all", "open", "preventive"] as const).map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f)}
            className="shrink-0"
          >
            {f === "all" ? "All" : f === "open" ? "Active" : "PM"}
          </Button>
        ))}
      </div>

      <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
        {filtered.map((task) => (
          <Link key={task.id} href={`/tasks/${task.id}`}>
            <Card className="active:bg-slate-50">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">{task.title}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {task.locationId
                        ? locMap[task.locationId]
                        : "No location"}
                      {task.assigneeId &&
                        ` · ${userMap[task.assigneeId]}`}
                    </p>
                    <div className="mt-2 flex gap-2">
                      <Badge
                        variant={
                          task.type === "preventive" ? "secondary" : "default"
                        }
                      >
                        {task.type}
                      </Badge>
                      <Badge variant={statusVariant[task.status]}>
                        {task.status.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">
                    {formatRelativeTime(task.updatedAt)}
                  </span>
                </div>
                {task.type === "preventive" && task.checklist.length > 0 && (
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-teal-500 transition-all"
                      style={{
                        width: `${
                          (task.checklist.filter((c) => c.completed).length /
                            task.checklist.length) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
