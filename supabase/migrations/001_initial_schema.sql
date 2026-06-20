-- FrontlineOps initial schema
-- Run in Supabase SQL editor or via supabase db push

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE departments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  floor TEXT,
  building TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('staff', 'supervisor', 'admin')),
  department_id UUID REFERENCES departments(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE inventory_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'hammer',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE inventory_subcategories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id UUID NOT NULL REFERENCES inventory_categories(id),
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (category_id, slug)
);

CREATE TABLE items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  manufacturer TEXT NOT NULL DEFAULT '',
  barcode TEXT NOT NULL UNIQUE,
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  image_url TEXT,
  department_id UUID NOT NULL REFERENCES departments(id),
  location_id UUID NOT NULL REFERENCES locations(id),
  category_id UUID NOT NULL REFERENCES inventory_categories(id),
  subcategory_id UUID NOT NULL REFERENCES inventory_subcategories(id),
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE inventory_adjustments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  item_id UUID NOT NULL REFERENCES items(id),
  delta INTEGER NOT NULL,
  quantity_after INTEGER NOT NULL,
  user_id UUID NOT NULL REFERENCES profiles(id),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL CHECK (type IN ('reactive', 'preventive')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'cancelled')),
  department_id UUID NOT NULL REFERENCES departments(id),
  location_id UUID REFERENCES locations(id),
  assignee_id UUID REFERENCES profiles(id),
  created_by_id UUID NOT NULL REFERENCES profiles(id),
  checklist JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  body TEXT NOT NULL,
  author_id UUID NOT NULL REFERENCES profiles(id),
  target_user_id UUID REFERENCES profiles(id),
  entity_type TEXT CHECK (entity_type IN ('item', 'location', 'task')),
  entity_id UUID,
  is_handover BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE reminders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  author_id UUID NOT NULL REFERENCES profiles(id),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE knowledge_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'wrench',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE knowledge_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id UUID NOT NULL REFERENCES knowledge_categories(id),
  title TEXT NOT NULL,
  value TEXT NOT NULL,
  details TEXT,
  search_text TEXT,
  item_id UUID REFERENCES items(id),
  location_id UUID REFERENCES locations(id),
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_items_category ON items(category_id);
CREATE INDEX idx_items_subcategory ON items(subcategory_id);
CREATE INDEX idx_items_barcode ON items(barcode);
CREATE INDEX idx_items_department ON items(department_id);
CREATE INDEX idx_adjustments_item ON inventory_adjustments(item_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_assignee ON tasks(assignee_id);
CREATE INDEX idx_notes_created ON notes(created_at DESC);
CREATE INDEX idx_knowledge_category ON knowledge_entries(category_id);
CREATE INDEX idx_knowledge_location ON knowledge_entries(location_id);
CREATE INDEX idx_knowledge_item ON knowledge_entries(item_id);

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER items_updated_at
  BEFORE UPDATE ON items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tasks_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- RLS
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_subcategories ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_entries ENABLE ROW LEVEL SECURITY;

-- Authenticated users can read all org data (single-org MVP)
CREATE POLICY "Authenticated read departments" ON departments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read locations" ON locations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read profiles" ON profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read inventory categories" ON inventory_categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated insert inventory categories" ON inventory_categories FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated read inventory subcategories" ON inventory_subcategories FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated insert inventory subcategories" ON inventory_subcategories FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated read items" ON items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read adjustments" ON inventory_adjustments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read tasks" ON tasks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read notes" ON notes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read reminders" ON reminders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read knowledge categories" ON knowledge_categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read knowledge" ON knowledge_entries FOR SELECT TO authenticated USING (true);

-- Write policies for staff
CREATE POLICY "Authenticated insert items" ON items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated update items" ON items FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated insert adjustments" ON inventory_adjustments FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated insert tasks" ON tasks FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated update tasks" ON tasks FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated insert notes" ON notes FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated insert reminders" ON reminders FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated insert knowledge" ON knowledge_entries FOR INSERT TO authenticated WITH CHECK (true);

-- Storage bucket for item photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('item-photos', 'item-photos', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated upload photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'item-photos');

CREATE POLICY "Authenticated read own photos"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'item-photos');

-- Seed departments and locations
INSERT INTO departments (name, slug) VALUES
  ('Maintenance', 'maintenance'),
  ('Housekeeping', 'housekeeping'),
  ('Kitchen', 'kitchen'),
  ('Operations', 'operations')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO locations (name, floor, building) VALUES
  ('Main Store', 'B1', 'Main'),
  ('Pump Room', 'B2', 'Main'),
  ('Attic', '5', 'Main'),
  ('Room 302', '3', 'East Wing'),
  ('Room 415', '4', 'West Wing'),
  ('HVAC Plant', 'R', 'Main'),
  ('Lobby', '1', 'Main');
