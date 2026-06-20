"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { reactiveTemplates } from "@/lib/api/mock/seed";
import { useRepos } from "@/lib/api";
import { useOffline } from "@/lib/hooks/useOffline";
import { queueOrExecute } from "@/lib/offline/sync";
import type { Location, User } from "@/lib/api/types";

export default function NewTaskPage() {
  const router = useRouter();
  const repos = useRepos();
  const { isOnline, refreshPending } = useOffline();
  const [locations, setLocations] = useState<Location[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      repos.reference.listLocations(),
      repos.reference.getCurrentUser(),
    ]).then(([locs, me]) => {
      setLocations(locs);
      setCurrentUser(me);
    });
  }, [repos]);

  const template = reactiveTemplates.find((t) => t.id === selectedTemplate);

  const handleCreate = async () => {
    if (!template || !selectedLocation || !currentUser) return;
    setSaving(true);
    try {
      const location = locations.find((l) => l.id === selectedLocation);
      await queueOrExecute(
        isOnline,
        "task_create",
        {
          title: `${template.title} - ${location?.name}`,
          type: "reactive",
          status: "open",
          departmentId: currentUser.departmentId,
          locationId: selectedLocation,
          assigneeId: currentUser.id,
          createdById: currentUser.id,
          checklist: [],
        },
        () =>
          repos.tasks.createTask({
            title: `${template.title} - ${location?.name}`,
            type: "reactive",
            status: "open",
            departmentId: currentUser.departmentId,
            locationId: selectedLocation,
            assigneeId: currentUser.id,
            createdById: currentUser.id,
            checklist: [],
          })
      );
      await refreshPending();
      router.push("/tasks");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title="New Task">
      {step === 1 && (
        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-600">
            Step 1 — What&apos;s the issue?
          </p>
          {reactiveTemplates.map((tpl) => (
            <Card
              key={tpl.id}
              className={`cursor-pointer transition-colors ${
                selectedTemplate === tpl.id
                  ? "border-teal-500 bg-teal-50"
                  : "active:bg-slate-50"
              }`}
              onClick={() => {
                setSelectedTemplate(tpl.id);
                setStep(2);
              }}
            >
              <CardContent className="p-4">
                <p className="text-lg font-semibold">{tpl.title}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-600">
            Step 2 — Where?
          </p>
          <div className="grid grid-cols-2 gap-2">
            {locations.map((loc) => (
              <Button
                key={loc.id}
                variant={selectedLocation === loc.id ? "default" : "outline"}
                className="h-14"
                onClick={() => setSelectedLocation(loc.id)}
              >
                {loc.name}
              </Button>
            ))}
          </div>
          {selectedLocation && (
            <Button
              size="lg"
              className="mt-4 w-full"
              onClick={handleCreate}
              disabled={saving}
            >
              {saving ? "Creating..." : "Create Task (tap 3)"}
            </Button>
          )}
          <Button variant="ghost" onClick={() => setStep(1)}>
            Back
          </Button>
        </div>
      )}
    </AppShell>
  );
}
