import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { OfflineAction, OfflineActionType } from "../api/types";

interface OfflineDB extends DBSchema {
  actions: {
    key: string;
    value: OfflineAction;
    indexes: { "by-created": string };
  };
}

const DB_NAME = "frontlineops-offline";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<OfflineDB>> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<OfflineDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const store = db.createObjectStore("actions", { keyPath: "id" });
        store.createIndex("by-created", "createdAt");
      },
    });
  }
  return dbPromise;
}

function uid() {
  return `offline-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function enqueueAction(
  type: OfflineActionType,
  payload: Record<string, unknown>
): Promise<OfflineAction> {
  const db = await getDb();
  const action: OfflineAction = {
    id: uid(),
    type,
    payload,
    createdAt: new Date().toISOString(),
    retries: 0,
  };
  await db.add("actions", action);
  return action;
}

export async function listPendingActions(): Promise<OfflineAction[]> {
  const db = await getDb();
  return db.getAllFromIndex("actions", "by-created");
}

export async function removeAction(id: string) {
  const db = await getDb();
  await db.delete("actions", id);
}

export async function markActionError(id: string, error: string) {
  const db = await getDb();
  const action = await db.get("actions", id);
  if (!action) return;
  action.retries += 1;
  action.lastError = error;
  await db.put("actions", action);
}

export async function clearAllActions() {
  const db = await getDb();
  await db.clear("actions");
}
