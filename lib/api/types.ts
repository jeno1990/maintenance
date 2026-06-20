export type DepartmentSlug = "maintenance" | "housekeeping" | "kitchen" | "operations";

export type TaskType = "reactive" | "preventive";
export type TaskStatus = "open" | "in_progress" | "completed" | "cancelled";
export type EntityType = "item" | "location" | "task";
export type UserRole = "staff" | "supervisor" | "admin";

export interface Department {
  id: string;
  name: string;
  slug: DepartmentSlug;
}

export interface Location {
  id: string;
  name: string;
  floor?: string;
  building?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId: string;
}

export interface InventoryCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: "zap" | "droplets" | "paintbrush" | "wind" | "sofa" | "wrench" | "hammer";
}

export interface InventorySubcategory {
  id: string;
  categoryId: string;
  slug: string;
  name: string;
}

export interface ItemMetadata {
  paintCode?: string;
  filterType?: string;
  expiryDate?: string;
  model?: string;
  notes?: string;
}

export interface Item {
  id: string;
  name: string;
  manufacturer: string;
  barcode: string;
  quantity: number;
  departmentId: string;
  locationId: string;
  categoryId: string;
  subcategoryId: string;
  imageUrl?: string;
  metadata: ItemMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryAdjustment {
  id: string;
  itemId: string;
  delta: number;
  quantityAfter: number;
  userId: string;
  note?: string;
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  type: TaskType;
  status: TaskStatus;
  departmentId: string;
  locationId?: string;
  assigneeId?: string;
  createdById: string;
  checklist: ChecklistItem[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface Note {
  id: string;
  body: string;
  authorId: string;
  targetUserId?: string;
  entityType?: EntityType;
  entityId?: string;
  isHandover: boolean;
  createdAt: string;
}

export interface Reminder {
  id: string;
  title: string;
  body: string;
  authorId: string;
  expiresAt?: string;
  createdAt: string;
}

export interface KnowledgeCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon:
    | "paint"
    | "key"
    | "truck"
    | "wind"
    | "droplets"
    | "zap"
    | "wrench";
}

export interface KnowledgeEntry {
  id: string;
  categoryId: string;
  title: string;
  value: string;
  details?: string;
  /** Extra text for search — room numbers, aliases, vendor nicknames */
  searchText?: string;
  itemId?: string;
  locationId?: string;
  tags: string[];
  createdAt: string;
}

export interface AiIngestionResult {
  name: string;
  manufacturer: string;
  barcode?: string;
  expiryDate?: string;
  departmentSlug: DepartmentSlug;
  locationName?: string;
  metadata: ItemMetadata;
}

export type OfflineActionType =
  | "inventory_adjust"
  | "task_update"
  | "task_create"
  | "note_create";

export interface OfflineAction {
  id: string;
  type: OfflineActionType;
  payload: Record<string, unknown>;
  createdAt: string;
  retries: number;
  lastError?: string;
}
