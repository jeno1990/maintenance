"use client";

import type { Repositories } from "../api/repositories/interfaces";
import type { OfflineAction } from "../api/types";
import { createClient, isSupabaseConfigured } from "../supabase/client";
import {
  enqueueAction,
  listPendingActions,
  markActionError,
  removeAction,
} from "./queue";

export async function executeAction(
  repos: Repositories,
  action: OfflineAction
): Promise<void> {
  switch (action.type) {
    case "inventory_adjust": {
      const { itemId, delta, userId, note } = action.payload as {
        itemId: string;
        delta: number;
        userId: string;
        note?: string;
      };
      await repos.inventory.adjustQuantity(itemId, delta, userId, note);
      break;
    }
    case "task_create": {
      await repos.tasks.createTask(
        action.payload as Parameters<Repositories["tasks"]["createTask"]>[0]
      );
      break;
    }
    case "task_update": {
      const { id, updates, checklistItemId } = action.payload as {
        id: string;
        updates?: Parameters<Repositories["tasks"]["updateTask"]>[1];
        checklistItemId?: string;
      };
      if (checklistItemId) {
        await repos.tasks.toggleChecklistItem(id, checklistItemId);
      } else if (updates) {
        await repos.tasks.updateTask(id, updates);
      }
      break;
    }
    case "note_create": {
      await repos.notes.createNote(
        action.payload as Parameters<Repositories["notes"]["createNote"]>[0]
      );
      break;
    }
    default:
      throw new Error(`Unknown action type: ${action.type}`);
  }
}

async function syncViaSupabaseBatch(
  actions: OfflineAction[]
): Promise<{ synced: number; failed: number }> {
  const supabase = createClient();
  const { data, error } = await supabase.functions.invoke(
    "sync-offline-batch",
    { body: { actions } }
  );

  if (error) throw error;

  const results = (data?.results ?? []) as {
    id: string;
    success: boolean;
    error?: string;
  }[];

  let synced = 0;
  let failed = 0;

  for (const result of results) {
    if (result.success) {
      await removeAction(result.id);
      synced++;
    } else {
      await markActionError(result.id, result.error ?? "Sync failed");
      failed++;
    }
  }

  return { synced, failed };
}

export async function syncPendingActions(
  repos: Repositories
): Promise<{ synced: number; failed: number }> {
  const pending = await listPendingActions();
  if (pending.length === 0) return { synced: 0, failed: 0 };

  if (isSupabaseConfigured()) {
    try {
      return await syncViaSupabaseBatch(pending);
    } catch {
      // Fall through to individual replay
    }
  }

  let synced = 0;
  let failed = 0;

  for (const action of pending) {
    try {
      await executeAction(repos, action);
      await removeAction(action.id);
      synced++;
    } catch (err) {
      await markActionError(
        action.id,
        err instanceof Error ? err.message : "Sync failed"
      );
      failed++;
    }
  }

  return { synced, failed };
}

export async function queueOrExecute<T>(
  isOnline: boolean,
  type: OfflineAction["type"],
  payload: Record<string, unknown>,
  execute: () => Promise<T>
): Promise<T | OfflineAction> {
  if (!isOnline) {
    return enqueueAction(type, payload);
  }
  return execute();
}
