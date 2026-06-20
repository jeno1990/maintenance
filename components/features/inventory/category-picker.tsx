"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label, Select } from "@/components/ui/select";
import { useRepos } from "@/lib/api";
import type { InventoryCategory, InventorySubcategory } from "@/lib/api/types";

interface CategoryPickerProps {
  categoryId: string;
  subcategoryId: string;
  onCategoryChange: (categoryId: string) => void;
  onSubcategoryChange: (subcategoryId: string) => void;
}

export function CategoryPicker({
  categoryId,
  subcategoryId,
  onCategoryChange,
  onSubcategoryChange,
}: CategoryPickerProps) {
  const repos = useRepos();
  const [categories, setCategories] = useState<InventoryCategory[]>([]);
  const [subcategories, setSubcategories] = useState<InventorySubcategory[]>([]);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [showNewSubcategory, setShowNewSubcategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newSubcategoryName, setNewSubcategoryName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    repos.inventory.listCategories().then(setCategories);
  }, [repos]);

  useEffect(() => {
    if (!categoryId) {
      setSubcategories([]);
      return;
    }
    repos.inventory.listSubcategories(categoryId).then((subs) => {
      setSubcategories(subs);
      if (subs.length > 0 && !subs.find((s) => s.id === subcategoryId)) {
        onSubcategoryChange(subs[0].id);
      }
    });
  }, [repos, categoryId, subcategoryId, onSubcategoryChange]);

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    setSaving(true);
    try {
      const cat = await repos.inventory.createCategory({
        name: newCategoryName.trim(),
      });
      const updated = await repos.inventory.listCategories();
      setCategories(updated);
      onCategoryChange(cat.id);
      setNewCategoryName("");
      setShowNewCategory(false);
    } finally {
      setSaving(false);
    }
  };

  const handleAddSubcategory = async () => {
    if (!newSubcategoryName.trim() || !categoryId) return;
    setSaving(true);
    try {
      const sub = await repos.inventory.createSubcategory(categoryId, {
        name: newSubcategoryName.trim(),
      });
      const updated = await repos.inventory.listSubcategories(categoryId);
      setSubcategories(updated);
      onSubcategoryChange(sub.id);
      setNewSubcategoryName("");
      setShowNewSubcategory(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-semibold text-slate-700">
        Where does this item belong?
      </p>

      <div>
        <Label htmlFor="category">Category</Label>
        <Select
          id="category"
          value={categoryId}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          <option value="">Select category...</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </Select>
        {!showNewCategory ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-2"
            onClick={() => setShowNewCategory(true)}
          >
            <Plus className="mr-1 h-4 w-4" />
            Add new category
          </Button>
        ) : (
          <div className="mt-2 flex gap-2">
            <Input
              placeholder="e.g. Carpentry"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
            />
            <Button
              type="button"
              size="sm"
              onClick={handleAddCategory}
              disabled={saving || !newCategoryName.trim()}
            >
              Add
            </Button>
          </div>
        )}
      </div>

      {categoryId && (
        <div>
          <Label htmlFor="subcategory">Type / subcategory</Label>
          <Select
            id="subcategory"
            value={subcategoryId}
            onChange={(e) => onSubcategoryChange(e.target.value)}
          >
            <option value="">Select type...</option>
            {subcategories.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.name}
              </option>
            ))}
          </Select>
          {!showNewSubcategory ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-2"
              onClick={() => setShowNewSubcategory(true)}
            >
              <Plus className="mr-1 h-4 w-4" />
              Add new type
            </Button>
          ) : (
            <div className="mt-2 flex gap-2">
              <Input
                placeholder="e.g. Batteries"
                value={newSubcategoryName}
                onChange={(e) => setNewSubcategoryName(e.target.value)}
              />
              <Button
                type="button"
                size="sm"
                onClick={handleAddSubcategory}
                disabled={saving || !newSubcategoryName.trim()}
              >
                Add
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
