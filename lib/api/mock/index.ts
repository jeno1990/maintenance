"use client";

import { DEFAULT_ITEM_IMAGE } from "@/lib/constants";
import {
  adjustments as seedAdjustments,
  CURRENT_USER_ID,
  departments,
  inventoryCategories,
  inventorySubcategories,
  items as seedItems,
  knowledgeEntries,
  knowledgeCategories,
  locations,
  notes as seedNotes,
  reminders,
  tasks as seedTasks,
  users,
} from "./seed";
import type {
  AiIngestionResult,
  InventoryAdjustment,
  InventoryCategory,
  InventorySubcategory,
  Item,
  KnowledgeEntry,
  KnowledgeCategory,
  Note,
  Reminder,
  Task,
  TaskStatus,
} from "../types";
import type {
  IAiRepository,
  IInventoryRepository,
  IKnowledgeRepository,
  INoteRepository,
  IReferenceRepository,
  ITaskRepository,
} from "../repositories/interfaces";

const STORAGE_KEY = "frontlineops-mock-data-v3";

interface MockStore {
  items: Item[];
  adjustments: InventoryAdjustment[];
  tasks: Task[];
  notes: Note[];
  reminders: Reminder[];
  knowledgeEntries: KnowledgeEntry[];
  customCategories: InventoryCategory[];
  customSubcategories: InventorySubcategory[];
}

function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function allCategories(store: MockStore): InventoryCategory[] {
  return [...inventoryCategories, ...store.customCategories];
}

function allSubcategories(store: MockStore): InventorySubcategory[] {
  return [...inventorySubcategories, ...store.customSubcategories];
}

function loadStore(): MockStore {
  if (typeof window === "undefined") {
    return {
      items: [...seedItems],
      adjustments: [...seedAdjustments],
      tasks: [...seedTasks],
      notes: [...seedNotes],
      reminders: [...reminders],
      knowledgeEntries: [...knowledgeEntries],
      customCategories: [],
      customSubcategories: [],
    };
  }
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as MockStore;
      return {
        ...parsed,
        customCategories: parsed.customCategories ?? [],
        customSubcategories: parsed.customSubcategories ?? [],
      };
    } catch {
      // fall through
    }
  }
  const initial: MockStore = {
    items: [...seedItems],
    adjustments: [...seedAdjustments],
    tasks: [...seedTasks],
    notes: [...seedNotes],
    reminders: [...reminders],
    knowledgeEntries: [...knowledgeEntries],
    customCategories: [],
    customSubcategories: [],
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function saveStore(store: MockStore) {
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }
}

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function withDefaultImage(item: Item): Item {
  return { ...item, imageUrl: item.imageUrl ?? DEFAULT_ITEM_IMAGE };
}

export class MockInventoryRepository implements IInventoryRepository {
  async listCategories() {
    const store = loadStore();
    const cats = allCategories(store);
    return cats
      .map((cat) => ({
        ...cat,
        itemCount: store.items.filter((i) => i.categoryId === cat.id).length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async getCategory(idOrSlug: string) {
    const store = loadStore();
    return (
      allCategories(store).find(
        (c) => c.id === idOrSlug || c.slug === idOrSlug
      ) ?? null
    );
  }

  async listSubcategories(categoryId: string) {
    const store = loadStore();
    const cat = await this.getCategory(categoryId);
    const resolvedId = cat?.id ?? categoryId;
    return allSubcategories(store)
      .filter((s) => s.categoryId === resolvedId)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async createCategory(data: { name: string; description?: string }) {
    const store = loadStore();
    const slug = slugify(data.name);
    const category: InventoryCategory = {
      id: uid("cat-inv"),
      slug,
      name: data.name.trim(),
      description: data.description?.trim() ?? "",
      icon: "hammer",
    };
    store.customCategories.push(category);
    saveStore(store);
    return category;
  }

  async createSubcategory(categoryId: string, data: { name: string }) {
    const store = loadStore();
    const cat = await this.getCategory(categoryId);
    if (!cat) throw new Error("Category not found");
    const subcategory: InventorySubcategory = {
      id: uid("sub-inv"),
      categoryId: cat.id,
      slug: slugify(data.name),
      name: data.name.trim(),
    };
    store.customSubcategories.push(subcategory);
    saveStore(store);
    return subcategory;
  }

  async listItems(filters?: {
    categoryId?: string;
    subcategoryId?: string;
    query?: string;
  }) {
    let result = loadStore().items.map(withDefaultImage);
    if (filters?.categoryId) {
      const cat = await this.getCategory(filters.categoryId);
      const resolvedId = cat?.id ?? filters.categoryId;
      result = result.filter((i) => i.categoryId === resolvedId);
    }
    if (filters?.subcategoryId) {
      result = result.filter((i) => i.subcategoryId === filters.subcategoryId);
    }
    if (filters?.query?.trim()) {
      const q = filters.query.toLowerCase();
      result = result.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.barcode.toLowerCase().includes(q) ||
          i.manufacturer.toLowerCase().includes(q)
      );
    }
    return result.sort((a, b) => a.name.localeCompare(b.name));
  }

  async getItem(id: string) {
    const item = loadStore().items.find((i) => i.id === id);
    return item ? withDefaultImage(item) : null;
  }

  async getItemByBarcode(barcode: string) {
    const normalized = barcode.trim().toUpperCase();
    const item = loadStore().items.find(
      (i) => i.barcode.toUpperCase() === normalized
    );
    return item ? withDefaultImage(item) : null;
  }

  async adjustQuantity(
    itemId: string,
    delta: number,
    userId: string,
    note?: string
  ) {
    const store = loadStore();
    const item = store.items.find((i) => i.id === itemId);
    if (!item) throw new Error("Item not found");

    const quantityAfter = Math.max(0, item.quantity + delta);
    item.quantity = quantityAfter;
    item.updatedAt = new Date().toISOString();

    const adjustment: InventoryAdjustment = {
      id: uid("adj"),
      itemId,
      delta,
      quantityAfter,
      userId,
      note,
      createdAt: new Date().toISOString(),
    };
    store.adjustments.unshift(adjustment);
    saveStore(store);
    return adjustment;
  }

  async listAdjustments(itemId?: string) {
    const all = loadStore().adjustments;
    return itemId ? all.filter((a) => a.itemId === itemId) : all;
  }

  async createItem(data: Omit<Item, "id" | "createdAt" | "updatedAt">) {
    const store = loadStore();
    const now = new Date().toISOString();
    const item: Item = {
      ...data,
      id: uid("item"),
      createdAt: now,
      updatedAt: now,
    };
    store.items.unshift(item);
    saveStore(store);
    return item;
  }
}

export class MockTaskRepository implements ITaskRepository {
  async listTasks(filters?: {
    status?: TaskStatus;
    assigneeId?: string;
    type?: Task["type"];
  }) {
    let result = loadStore().tasks;
    if (filters?.status) {
      result = result.filter((t) => t.status === filters.status);
    }
    if (filters?.assigneeId) {
      result = result.filter((t) => t.assigneeId === filters.assigneeId);
    }
    if (filters?.type) {
      result = result.filter((t) => t.type === filters.type);
    }
    return result.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async getTask(id: string) {
    return loadStore().tasks.find((t) => t.id === id) ?? null;
  }

  async createTask(
    data: Omit<Task, "id" | "createdAt" | "updatedAt" | "completedAt">
  ) {
    const store = loadStore();
    const now = new Date().toISOString();
    const task: Task = {
      ...data,
      id: uid("task"),
      createdAt: now,
      updatedAt: now,
    };
    store.tasks.unshift(task);
    saveStore(store);
    return task;
  }

  async updateTask(id: string, updates: Partial<Task>) {
    const store = loadStore();
    const idx = store.tasks.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error("Task not found");

    const updated: Task = {
      ...store.tasks[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    if (updates.status === "completed" && !updated.completedAt) {
      updated.completedAt = new Date().toISOString();
    }
    store.tasks[idx] = updated;
    saveStore(store);
    return updated;
  }

  async toggleChecklistItem(taskId: string, checklistItemId: string) {
    const store = loadStore();
    const task = store.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error("Task not found");

    task.checklist = task.checklist.map((c) =>
      c.id === checklistItemId ? { ...c, completed: !c.completed } : c
    );
    task.updatedAt = new Date().toISOString();
    if (task.checklist.every((c) => c.completed) && task.checklist.length > 0) {
      task.status = "completed";
      task.completedAt = new Date().toISOString();
    } else if (task.status === "open") {
      task.status = "in_progress";
    }
    saveStore(store);
    return task;
  }
}

export class MockNoteRepository implements INoteRepository {
  async listNotes(filters?: {
    handoverOnly?: boolean;
    entityType?: Note["entityType"];
    entityId?: string;
  }) {
    let result = loadStore().notes;
    if (filters?.handoverOnly) {
      result = result.filter((n) => n.isHandover);
    }
    if (filters?.entityType && filters?.entityId) {
      result = result.filter(
        (n) =>
          n.entityType === filters.entityType &&
          n.entityId === filters.entityId
      );
    }
    return result.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async createNote(data: Omit<Note, "id" | "createdAt">) {
    const store = loadStore();
    const note: Note = {
      ...data,
      id: uid("note"),
      createdAt: new Date().toISOString(),
    };
    store.notes.unshift(note);
    saveStore(store);
    return note;
  }

  async listReminders() {
    return loadStore().reminders;
  }
}

export class MockKnowledgeRepository implements IKnowledgeRepository {
  async listCategories() {
    const entries = loadStore().knowledgeEntries;
    return knowledgeCategories.map((cat) => ({
      ...cat,
      entryCount: entries.filter((e) => e.categoryId === cat.id).length,
    })) as (KnowledgeCategory & { entryCount: number })[];
  }

  async getCategory(id: string) {
    return knowledgeCategories.find((c) => c.id === id || c.slug === id) ?? null;
  }

  private filterEntries(
    entries: KnowledgeEntry[],
    options?: { categoryId?: string; query?: string; tag?: string }
  ) {
    let result = entries;
    if (options?.categoryId) {
      const cat = knowledgeCategories.find(
        (c) => c.id === options.categoryId || c.slug === options.categoryId
      );
      const resolvedId = cat?.id ?? options.categoryId;
      result = result.filter((e) => e.categoryId === resolvedId);
    }
    if (options?.tag) {
      result = result.filter((e) => e.tags.includes(options.tag!));
    }
    if (options?.query?.trim()) {
      const q = options.query.toLowerCase();
      result = result.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.value.toLowerCase().includes(q) ||
          (e.details?.toLowerCase().includes(q) ?? false) ||
          (e.searchText?.toLowerCase().includes(q) ?? false) ||
          e.tags.some((t) => t.includes(q))
      );
    }
    return result.sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));
  }

  async listEntries(options?: {
    categoryId?: string;
    query?: string;
    tag?: string;
  }) {
    return this.filterEntries(loadStore().knowledgeEntries, options);
  }

  async getByLocation(locationId: string) {
    return loadStore().knowledgeEntries.filter(
      (e) => e.locationId === locationId
    );
  }

  async getByItem(itemId: string) {
    return loadStore().knowledgeEntries.filter((e) => e.itemId === itemId);
  }

  async searchByBarcode(barcode: string) {
    const store = loadStore();
    const item = store.items.find(
      (i) => i.barcode.toUpperCase() === barcode.trim().toUpperCase()
    );
    if (!item) return [];
    return store.knowledgeEntries.filter(
      (e) => e.itemId === item.id || e.locationId === item.locationId
    );
  }
}

export class MockReferenceRepository implements IReferenceRepository {
  async listDepartments() {
    return departments;
  }

  async listLocations() {
    return locations;
  }

  async listUsers() {
    return users;
  }

  async getCurrentUser() {
    return users.find((u) => u.id === CURRENT_USER_ID)!;
  }
}

export class MockAiRepository implements IAiRepository {
  async ingestImage(_file: File): Promise<AiIngestionResult> {
    await new Promise((r) => setTimeout(r, 1200));
    return {
      name: "9V Door Lock Battery",
      manufacturer: "Energizer",
      barcode: `BAR-AI-${Date.now().toString(36).toUpperCase()}`,
      expiryDate: "2028-06-01",
      departmentSlug: "maintenance",
      locationName: "Main Store",
      metadata: {
        model: "EN22",
        notes: "Detected from product label (mock AI)",
      },
    };
  }
}

export function createMockRepositories() {
  return {
    inventory: new MockInventoryRepository(),
    tasks: new MockTaskRepository(),
    notes: new MockNoteRepository(),
    knowledge: new MockKnowledgeRepository(),
    reference: new MockReferenceRepository(),
    ai: new MockAiRepository(),
  };
}
