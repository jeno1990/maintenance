"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useRepos } from "@/lib/api";
import { useOffline } from "@/lib/hooks/useOffline";
import { queueOrExecute } from "@/lib/offline/sync";
import type { Location, User } from "@/lib/api/types";

export default function NewNotePage() {
  const router = useRouter();
  const repos = useRepos();
  const { isOnline, refreshPending } = useOffline();
  const [body, setBody] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [targetUserId, setTargetUserId] = useState<string | undefined>();
  const [entityId, setEntityId] = useState<string | undefined>();
  const [isHandover, setIsHandover] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      repos.reference.listUsers(),
      repos.reference.listLocations(),
      repos.reference.getCurrentUser(),
    ]).then(([usrs, locs, me]) => {
      setUsers(usrs.filter((u) => u.id !== me.id));
      setLocations(locs);
      setCurrentUser(me);
    });
  }, [repos]);

  const handleSubmit = async () => {
    if (!body.trim() || !currentUser) return;
    setSaving(true);
    try {
      await queueOrExecute(
        isOnline,
        "note_create",
        {
          body: body.trim(),
          authorId: currentUser.id,
          targetUserId,
          entityType: entityId ? "location" : undefined,
          entityId,
          isHandover,
        },
        () =>
          repos.notes.createNote({
            body: body.trim(),
            authorId: currentUser.id,
            targetUserId,
            entityType: entityId ? "location" : undefined,
            entityId,
            isHandover,
          })
      );
      await refreshPending();
      router.push("/notes");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title="New Note">
      <div className="space-y-4">
        <Textarea
          placeholder="Leave a note for your team..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={5}
        />

        <div>
          <p className="mb-2 text-sm font-medium text-slate-600">Direct to</p>
          <div className="flex flex-wrap gap-2">
            {users.map((u) => (
              <Button
                key={u.id}
                variant={targetUserId === u.id ? "default" : "outline"}
                size="sm"
                onClick={() =>
                  setTargetUserId(targetUserId === u.id ? undefined : u.id)
                }
              >
                @{u.name.split(" ")[0]}
              </Button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-slate-600">
            Attach to location
          </p>
          <div className="flex flex-wrap gap-2">
            {locations.slice(0, 6).map((loc) => (
              <Button
                key={loc.id}
                variant={entityId === loc.id ? "default" : "outline"}
                size="sm"
                onClick={() =>
                  setEntityId(entityId === loc.id ? undefined : loc.id)
                }
              >
                {loc.name}
              </Button>
            ))}
          </div>
        </div>

        <Button
          variant={isHandover ? "default" : "outline"}
          className="w-full"
          onClick={() => setIsHandover(!isHandover)}
        >
          {isHandover ? "✓ Shift handover note" : "Mark as shift handover"}
        </Button>

        <Button
          size="lg"
          className="w-full"
          onClick={handleSubmit}
          disabled={!body.trim() || saving}
        >
          {saving ? "Posting..." : "Post Note"}
        </Button>
      </div>
    </AppShell>
  );
}
