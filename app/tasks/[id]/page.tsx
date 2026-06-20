"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Check, CheckCircle2, Circle } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useRepos } from "@/lib/api";
import { useOffline } from "@/lib/hooks/useOffline";
import { queueOrExecute } from "@/lib/offline/sync";
import type { Location, Task, User } from "@/lib/api/types";

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const repos = useRepos();
  const { isOnline, refreshPending } = useOffline();
  const [task, setTask] = useState<Task | null>(null);
  const [location, setLocation] = useState<Location | null>(null);
  const [assignee, setAssignee] = useState<User | null>(null);

  const load = useCallback(async () => {
    const taskData = await repos.tasks.getTask(id);
    if (!taskData) return;
    setTask(taskData);
    if (taskData.locationId) {
      const locs = await repos.reference.listLocations();
      setLocation(locs.find((l) => l.id === taskData.locationId) ?? null);
    }
    if (taskData.assigneeId) {
      const users = await repos.reference.listUsers();
      setAssignee(users.find((u) => u.id === taskData.assigneeId) ?? null);
    }
  }, [repos, id]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleChecklist = async (checklistItemId: string) => {
    if (!task) return;
    await queueOrExecute(
      isOnline,
      "task_update",
      { id: task.id, updates: { checklistItemId } },
      () => repos.tasks.toggleChecklistItem(task.id, checklistItemId)
    );
    await load();
    await refreshPending();
  };

  const completeTask = async () => {
    if (!task) return;
    await queueOrExecute(
      isOnline,
      "task_update",
      { id: task.id, updates: { status: "completed" } },
      () => repos.tasks.updateTask(task.id, { status: "completed" })
    );
    await load();
    await refreshPending();
  };

  if (!task) {
    return (
      <AppShell title="Task">
        <p className="py-8 text-center text-slate-500">Loading...</p>
      </AppShell>
    );
  }

  return (
    <AppShell title={task.title}>
      <div className="space-y-4">
        <Card>
          <CardContent className="space-y-3 p-4">
            {task.description && (
              <p className="text-slate-600">{task.description}</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Badge>{task.type}</Badge>
              <Badge variant="secondary">{task.status.replace("_", " ")}</Badge>
              {location && <Badge variant="secondary">{location.name}</Badge>}
              {assignee && <Badge variant="secondary">{assignee.name}</Badge>}
            </div>
          </CardContent>
        </Card>

        {task.type === "preventive" && task.checklist.length > 0 && (
          <Card>
            <CardContent className="space-y-2 p-4">
              <p className="font-semibold">Checklist</p>
              {task.checklist.map((item) => (
                <button
                  key={item.id}
                  className="flex w-full min-h-12 items-center gap-3 rounded-xl p-3 text-left active:bg-slate-50"
                  onClick={() => toggleChecklist(item.id)}
                >
                  {item.completed ? (
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-teal-600" />
                  ) : (
                    <Circle className="h-6 w-6 shrink-0 text-slate-300" />
                  )}
                  <span
                    className={
                      item.completed ? "text-slate-400 line-through" : ""
                    }
                  >
                    {item.label}
                  </span>
                </button>
              ))}
            </CardContent>
          </Card>
        )}

        {task.status !== "completed" && (
          <Button
            variant="success"
            size="lg"
            className="w-full"
            onClick={completeTask}
          >
            <Check className="mr-2 h-5 w-5" />
            Mark Complete
          </Button>
        )}
      </div>
    </AppShell>
  );
}
