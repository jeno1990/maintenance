import { createClient } from "@/lib/supabase/client";
import type {
  AiIngestionResult,
  ChecklistItem,
  Department,
  InventoryAdjustment,
  InventoryCategory,
  InventorySubcategory,
  Item,
  ItemMetadata,
  KnowledgeEntry,
  KnowledgeCategory,
  Location,
  Note,
  Reminder,
  Task,
  TaskStatus,
  User,
} from "../types";
import type {
  IAiRepository,
  IInventoryRepository,
  IKnowledgeRepository,
  INoteRepository,
  IReferenceRepository,
  ITaskRepository,
  Repositories,
} from "../repositories/interfaces";

function mapItem(row: Record<string, unknown>): Item {
  return {
    id: row.id as string,
    name: row.name as string,
    manufacturer: row.manufacturer as string,
    barcode: row.barcode as string,
    quantity: row.quantity as number,
    departmentId: row.department_id as string,
    locationId: row.location_id as string,
    categoryId: row.category_id as string,
    subcategoryId: row.subcategory_id as string,
    imageUrl: row.image_url as string | undefined,
    metadata: (row.metadata as ItemMetadata) ?? {},
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function mapAdjustment(row: Record<string, unknown>): InventoryAdjustment {
  return {
    id: row.id as string,
    itemId: row.item_id as string,
    delta: row.delta as number,
    quantityAfter: row.quantity_after as number,
    userId: row.user_id as string,
    note: row.note as string | undefined,
    createdAt: row.created_at as string,
  };
}

function mapTask(row: Record<string, unknown>): Task {
  return {
    id: row.id as string,
    title: row.title as string,
    description: row.description as string | undefined,
    type: row.type as Task["type"],
    status: row.status as TaskStatus,
    departmentId: row.department_id as string,
    locationId: row.location_id as string | undefined,
    assigneeId: row.assignee_id as string | undefined,
    createdById: row.created_by_id as string,
    checklist: (row.checklist as ChecklistItem[]) ?? [],
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    completedAt: row.completed_at as string | undefined,
  };
}

function mapNote(row: Record<string, unknown>): Note {
  return {
    id: row.id as string,
    body: row.body as string,
    authorId: row.author_id as string,
    targetUserId: row.target_user_id as string | undefined,
    entityType: row.entity_type as Note["entityType"],
    entityId: row.entity_id as string | undefined,
    isHandover: row.is_handover as boolean,
    createdAt: row.created_at as string,
  };
}

function mapKnowledge(row: Record<string, unknown>): KnowledgeEntry {
  return {
    id: row.id as string,
    categoryId: row.category_id as string,
    title: row.title as string,
    value: row.value as string,
    details: row.details as string | undefined,
    searchText: row.search_text as string | undefined,
    itemId: row.item_id as string | undefined,
    locationId: row.location_id as string | undefined,
    tags: (row.tags as string[]) ?? [],
    createdAt: row.created_at as string,
  };
}

function mapKnowledgeCategory(row: Record<string, unknown>): KnowledgeCategory {
  return {
    id: row.id as string,
    slug: row.slug as string,
    name: row.name as string,
    description: row.description as string,
    icon: row.icon as KnowledgeCategory["icon"],
  };
}

class SupabaseInventoryRepository implements IInventoryRepository {
  private supabase = createClient();

  async listCategories() {
    const { data, error } = await this.supabase
      .from("inventory_categories")
      .select("*")
      .order("name");
    if (error) throw error;
    const cats = (data ?? []).map(
      (row): InventoryCategory => ({
        id: row.id as string,
        slug: row.slug as string,
        name: row.name as string,
        description: row.description as string,
        icon: row.icon as InventoryCategory["icon"],
      })
    );
    const { data: items } = await this.supabase.from("items").select("category_id");
    return cats.map((cat) => ({
      ...cat,
      itemCount: (items ?? []).filter((i) => i.category_id === cat.id).length,
    }));
  }

  async getCategory(idOrSlug: string) {
    const { data, error } = await this.supabase
      .from("inventory_categories")
      .select("*")
      .or(`id.eq.${idOrSlug},slug.eq.${idOrSlug}`)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      id: data.id as string,
      slug: data.slug as string,
      name: data.name as string,
      description: data.description as string,
      icon: data.icon as InventoryCategory["icon"],
    };
  }

  async listSubcategories(categoryId: string) {
    const cat = await this.getCategory(categoryId);
    const { data, error } = await this.supabase
      .from("inventory_subcategories")
      .select("*")
      .eq("category_id", cat?.id ?? categoryId)
      .order("name");
    if (error) throw error;
    return (data ?? []).map(
      (row): InventorySubcategory => ({
        id: row.id as string,
        categoryId: row.category_id as string,
        slug: row.slug as string,
        name: row.name as string,
      })
    );
  }

  async createCategory(data: { name: string; description?: string }) {
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const { data: row, error } = await this.supabase
      .from("inventory_categories")
      .insert({
        name: data.name,
        slug,
        description: data.description ?? "",
        icon: "hammer",
      })
      .select()
      .single();
    if (error) throw error;
    return {
      id: row.id as string,
      slug: row.slug as string,
      name: row.name as string,
      description: row.description as string,
      icon: row.icon as InventoryCategory["icon"],
    };
  }

  async createSubcategory(categoryId: string, data: { name: string }) {
    const cat = await this.getCategory(categoryId);
    if (!cat) throw new Error("Category not found");
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const { data: row, error } = await this.supabase
      .from("inventory_subcategories")
      .insert({
        category_id: cat.id,
        name: data.name,
        slug,
      })
      .select()
      .single();
    if (error) throw error;
    return {
      id: row.id as string,
      categoryId: row.category_id as string,
      slug: row.slug as string,
      name: row.name as string,
    };
  }

  async listItems(filters?: {
    categoryId?: string;
    subcategoryId?: string;
    query?: string;
  }) {
    let query = this.supabase.from("items").select("*").order("name");
    if (filters?.categoryId) {
      const cat = await this.getCategory(filters.categoryId);
      query = query.eq("category_id", cat?.id ?? filters.categoryId);
    }
    if (filters?.subcategoryId) {
      query = query.eq("subcategory_id", filters.subcategoryId);
    }
    const { data, error } = await query;
    if (error) throw error;
    let items = (data ?? []).map(mapItem);
    if (filters?.query?.trim()) {
      const q = filters.query.toLowerCase();
      items = items.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.barcode.toLowerCase().includes(q) ||
          i.manufacturer.toLowerCase().includes(q)
      );
    }
    return items;
  }

  async getItem(id: string) {
    const { data, error } = await this.supabase
      .from("items")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data ? mapItem(data) : null;
  }

  async getItemByBarcode(barcode: string) {
    const { data, error } = await this.supabase
      .from("items")
      .select("*")
      .ilike("barcode", barcode.trim())
      .maybeSingle();
    if (error) throw error;
    return data ? mapItem(data) : null;
  }

  async adjustQuantity(
    itemId: string,
    delta: number,
    userId: string,
    note?: string
  ) {
    const item = await this.getItem(itemId);
    if (!item) throw new Error("Item not found");

    const quantityAfter = Math.max(0, item.quantity + delta);
    const { error: updateError } = await this.supabase
      .from("items")
      .update({ quantity: quantityAfter })
      .eq("id", itemId);
    if (updateError) throw updateError;

    const { data, error } = await this.supabase
      .from("inventory_adjustments")
      .insert({
        item_id: itemId,
        delta,
        quantity_after: quantityAfter,
        user_id: userId,
        note,
      })
      .select()
      .single();
    if (error) throw error;
    return mapAdjustment(data);
  }

  async listAdjustments(itemId?: string) {
    let query = this.supabase
      .from("inventory_adjustments")
      .select("*")
      .order("created_at", { ascending: false });
    if (itemId) query = query.eq("item_id", itemId);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map(mapAdjustment);
  }

  async createItem(data: Omit<Item, "id" | "createdAt" | "updatedAt">) {
    const { data: row, error } = await this.supabase
      .from("items")
      .insert({
        name: data.name,
        manufacturer: data.manufacturer,
        barcode: data.barcode,
        quantity: data.quantity,
        department_id: data.departmentId,
        location_id: data.locationId,
        category_id: data.categoryId,
        subcategory_id: data.subcategoryId,
        image_url: data.imageUrl,
        metadata: data.metadata,
      })
      .select()
      .single();
    if (error) throw error;
    return mapItem(row);
  }
}

class SupabaseTaskRepository implements ITaskRepository {
  private supabase = createClient();

  async listTasks(filters?: {
    status?: TaskStatus;
    assigneeId?: string;
    type?: Task["type"];
  }) {
    let query = this.supabase
      .from("tasks")
      .select("*")
      .order("updated_at", { ascending: false });
    if (filters?.status) query = query.eq("status", filters.status);
    if (filters?.assigneeId) query = query.eq("assignee_id", filters.assigneeId);
    if (filters?.type) query = query.eq("type", filters.type);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map(mapTask);
  }

  async getTask(id: string) {
    const { data, error } = await this.supabase
      .from("tasks")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data ? mapTask(data) : null;
  }

  async createTask(
    data: Omit<Task, "id" | "createdAt" | "updatedAt" | "completedAt">
  ) {
    const { data: row, error } = await this.supabase
      .from("tasks")
      .insert({
        title: data.title,
        description: data.description,
        type: data.type,
        status: data.status,
        department_id: data.departmentId,
        location_id: data.locationId,
        assignee_id: data.assigneeId,
        created_by_id: data.createdById,
        checklist: data.checklist,
      })
      .select()
      .single();
    if (error) throw error;
    return mapTask(row);
  }

  async updateTask(id: string, updates: Partial<Task>) {
    const payload: Record<string, unknown> = {};
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.assigneeId !== undefined) payload.assignee_id = updates.assigneeId;
    if (updates.checklist !== undefined) payload.checklist = updates.checklist;
    if (updates.completedAt !== undefined) payload.completed_at = updates.completedAt;
    if (updates.status === "completed") payload.completed_at = new Date().toISOString();

    const { data, error } = await this.supabase
      .from("tasks")
      .update(payload)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return mapTask(data);
  }

  async toggleChecklistItem(taskId: string, checklistItemId: string) {
    const task = await this.getTask(taskId);
    if (!task) throw new Error("Task not found");

    const checklist = task.checklist.map((c) =>
      c.id === checklistItemId ? { ...c, completed: !c.completed } : c
    );
    const allDone = checklist.length > 0 && checklist.every((c) => c.completed);
    const updates: Partial<Task> = { checklist };
    if (allDone) {
      updates.status = "completed";
      updates.completedAt = new Date().toISOString();
    } else if (task.status === "open") {
      updates.status = "in_progress";
    }
    return this.updateTask(taskId, updates);
  }
}

class SupabaseNoteRepository implements INoteRepository {
  private supabase = createClient();

  async listNotes(filters?: {
    handoverOnly?: boolean;
    entityType?: Note["entityType"];
    entityId?: string;
  }) {
    let query = this.supabase
      .from("notes")
      .select("*")
      .order("created_at", { ascending: false });
    if (filters?.handoverOnly) query = query.eq("is_handover", true);
    if (filters?.entityType) query = query.eq("entity_type", filters.entityType);
    if (filters?.entityId) query = query.eq("entity_id", filters.entityId);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map(mapNote);
  }

  async createNote(data: Omit<Note, "id" | "createdAt">) {
    const { data: row, error } = await this.supabase
      .from("notes")
      .insert({
        body: data.body,
        author_id: data.authorId,
        target_user_id: data.targetUserId,
        entity_type: data.entityType,
        entity_id: data.entityId,
        is_handover: data.isHandover,
      })
      .select()
      .single();
    if (error) throw error;
    return mapNote(row);
  }

  async listReminders() {
    const { data, error } = await this.supabase
      .from("reminders")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map(
      (row): Reminder => ({
        id: row.id as string,
        title: row.title as string,
        body: row.body as string,
        authorId: row.author_id as string,
        expiresAt: row.expires_at as string | undefined,
        createdAt: row.created_at as string,
      })
    );
  }
}

class SupabaseKnowledgeRepository implements IKnowledgeRepository {
  private supabase = createClient();

  async listCategories() {
    const { data, error } = await this.supabase
      .from("knowledge_categories")
      .select("*")
      .order("name");
    if (error) throw error;
    return (data ?? []).map(mapKnowledgeCategory);
  }

  async getCategory(id: string) {
    const { data, error } = await this.supabase
      .from("knowledge_categories")
      .select("*")
      .or(`id.eq.${id},slug.eq.${id}`)
      .maybeSingle();
    if (error) throw error;
    return data ? mapKnowledgeCategory(data) : null;
  }

  async listEntries(options?: {
    categoryId?: string;
    query?: string;
    tag?: string;
  }) {
    let query = this.supabase.from("knowledge_entries").select("*").order("title");
    if (options?.categoryId) {
      const cat = await this.getCategory(options.categoryId);
      query = query.eq("category_id", cat?.id ?? options.categoryId);
    }
    const { data, error } = await query;
    if (error) throw error;
    let entries = (data ?? []).map(mapKnowledge);
    if (options?.tag) {
      entries = entries.filter((e) => e.tags.includes(options.tag!));
    }
    if (options?.query?.trim()) {
      const q = options.query.toLowerCase();
      entries = entries.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.value.toLowerCase().includes(q) ||
          (e.details?.toLowerCase().includes(q) ?? false) ||
          (e.searchText?.toLowerCase().includes(q) ?? false) ||
          e.tags.some((t) => t.includes(q))
      );
    }
    return entries;
  }

  async getByLocation(locationId: string) {
    const { data, error } = await this.supabase
      .from("knowledge_entries")
      .select("*")
      .eq("location_id", locationId);
    if (error) throw error;
    return (data ?? []).map(mapKnowledge);
  }

  async getByItem(itemId: string) {
    const { data, error } = await this.supabase
      .from("knowledge_entries")
      .select("*")
      .eq("item_id", itemId);
    if (error) throw error;
    return (data ?? []).map(mapKnowledge);
  }

  async searchByBarcode(barcode: string) {
    const supabase = createClient();
    const { data: item } = await supabase
      .from("items")
      .select("id, location_id")
      .ilike("barcode", barcode.trim())
      .maybeSingle();
    if (!item) return [];
    const { data, error } = await supabase
      .from("knowledge_entries")
      .select("*")
      .or(`item_id.eq.${item.id},location_id.eq.${item.location_id}`);
    if (error) throw error;
    return (data ?? []).map(mapKnowledge);
  }
}

class SupabaseReferenceRepository implements IReferenceRepository {
  private supabase = createClient();
  private cachedUser: User | null = null;

  async listDepartments() {
    const { data, error } = await this.supabase.from("departments").select("*");
    if (error) throw error;
    return (data ?? []).map(
      (row): Department => ({
        id: row.id as string,
        name: row.name as string,
        slug: row.slug as Department["slug"],
      })
    );
  }

  async listLocations() {
    const { data, error } = await this.supabase.from("locations").select("*");
    if (error) throw error;
    return (data ?? []).map(
      (row): Location => ({
        id: row.id as string,
        name: row.name as string,
        floor: row.floor as string | undefined,
        building: row.building as string | undefined,
      })
    );
  }

  async listUsers() {
    const { data, error } = await this.supabase.from("profiles").select("*");
    if (error) throw error;
    return (data ?? []).map(
      (row): User => ({
        id: row.id as string,
        name: row.name as string,
        email: row.email as string,
        role: row.role as User["role"],
        departmentId: row.department_id as string,
      })
    );
  }

  async getCurrentUser() {
    if (this.cachedUser) return this.cachedUser;
    const {
      data: { user },
    } = await this.supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const { data, error } = await this.supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();
    if (error) throw error;

    this.cachedUser = {
      id: data.id as string,
      name: data.name as string,
      email: data.email as string,
      role: data.role as User["role"],
      departmentId: data.department_id as string,
    };
    return this.cachedUser;
  }
}

class SupabaseAiRepository implements IAiRepository {
  private supabase = createClient();

  async ingestImage(file: File): Promise<AiIngestionResult> {
    const formData = new FormData();
    formData.append("image", file);

    const { data, error } = await this.supabase.functions.invoke(
      "ingest-item-image",
      { body: formData }
    );
    if (error) throw error;
    return data as AiIngestionResult;
  }
}

export function createSupabaseRepositories(): Repositories {
  return {
    inventory: new SupabaseInventoryRepository(),
    tasks: new SupabaseTaskRepository(),
    notes: new SupabaseNoteRepository(),
    knowledge: new SupabaseKnowledgeRepository(),
    reference: new SupabaseReferenceRepository(),
    ai: new SupabaseAiRepository(),
  };
}
