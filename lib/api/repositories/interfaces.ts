import type {
  AiIngestionResult,
  Department,
  InventoryAdjustment,
  InventoryCategory,
  InventorySubcategory,
  Item,
  KnowledgeEntry,
  KnowledgeCategory,
  Location,
  Note,
  Reminder,
  Task,
  TaskStatus,
  User,
} from "../types";

export interface IInventoryRepository {
  listCategories(): Promise<(InventoryCategory & { itemCount: number })[]>;
  getCategory(idOrSlug: string): Promise<InventoryCategory | null>;
  listSubcategories(categoryId: string): Promise<InventorySubcategory[]>;
  createCategory(data: { name: string; description?: string }): Promise<InventoryCategory>;
  createSubcategory(
    categoryId: string,
    data: { name: string }
  ): Promise<InventorySubcategory>;
  listItems(filters?: {
    categoryId?: string;
    subcategoryId?: string;
    query?: string;
  }): Promise<Item[]>;
  getItem(id: string): Promise<Item | null>;
  getItemByBarcode(barcode: string): Promise<Item | null>;
  adjustQuantity(
    itemId: string,
    delta: number,
    userId: string,
    note?: string
  ): Promise<InventoryAdjustment>;
  listAdjustments(itemId?: string): Promise<InventoryAdjustment[]>;
  createItem(item: Omit<Item, "id" | "createdAt" | "updatedAt">): Promise<Item>;
}

export interface ITaskRepository {
  listTasks(filters?: {
    status?: TaskStatus;
    assigneeId?: string;
    type?: Task["type"];
  }): Promise<Task[]>;
  getTask(id: string): Promise<Task | null>;
  createTask(
    task: Omit<Task, "id" | "createdAt" | "updatedAt" | "completedAt">
  ): Promise<Task>;
  updateTask(id: string, updates: Partial<Task>): Promise<Task>;
  toggleChecklistItem(
    taskId: string,
    checklistItemId: string
  ): Promise<Task>;
}

export interface INoteRepository {
  listNotes(filters?: {
    handoverOnly?: boolean;
    entityType?: Note["entityType"];
    entityId?: string;
  }): Promise<Note[]>;
  createNote(
    note: Omit<Note, "id" | "createdAt">
  ): Promise<Note>;
  listReminders(): Promise<Reminder[]>;
}

export interface IKnowledgeRepository {
  listCategories(): Promise<KnowledgeCategory[]>;
  getCategory(id: string): Promise<KnowledgeCategory | null>;
  listEntries(options?: {
    categoryId?: string;
    query?: string;
    tag?: string;
  }): Promise<KnowledgeEntry[]>;
  getByLocation(locationId: string): Promise<KnowledgeEntry[]>;
  getByItem(itemId: string): Promise<KnowledgeEntry[]>;
  searchByBarcode(barcode: string): Promise<KnowledgeEntry[]>;
}

export interface IReferenceRepository {
  listDepartments(): Promise<Department[]>;
  listLocations(): Promise<Location[]>;
  listUsers(): Promise<User[]>;
  getCurrentUser(): Promise<User>;
}

export interface IAiRepository {
  ingestImage(file: File): Promise<AiIngestionResult>;
}

export interface Repositories {
  inventory: IInventoryRepository;
  tasks: ITaskRepository;
  notes: INoteRepository;
  knowledge: IKnowledgeRepository;
  reference: IReferenceRepository;
  ai: IAiRepository;
}
