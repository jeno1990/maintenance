"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Camera, Loader2, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryPicker } from "@/components/features/inventory/category-picker";
import { Input } from "@/components/ui/input";
import { useRepos } from "@/lib/api";
import { DEFAULT_ITEM_IMAGE } from "@/lib/constants";
import type { AiIngestionResult, Department, Location } from "@/lib/api/types";

export function AddItemForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const repos = useRepos();
  const fileRef = useRef<HTMLInputElement>(null);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [currentUser, setCurrentUser] = useState<
    Awaited<ReturnType<typeof repos.reference.getCurrentUser>> | null
  >(null);
  const [processing, setProcessing] = useState(false);
  const [form, setForm] = useState({
    name: "",
    manufacturer: "",
    barcode: searchParams.get("barcode") ?? "",
    quantity: "0",
    departmentId: "",
    locationId: "",
    categoryId: "",
    subcategoryId: "",
  });
  const [aiUsed, setAiUsed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      repos.reference.listDepartments(),
      repos.reference.listLocations(),
      repos.reference.getCurrentUser(),
      repos.inventory.listCategories(),
    ]).then(([depts, locs, me, cats]) => {
      setDepartments(depts);
      setLocations(locs);
      setCurrentUser(me);
      const defaultCat = cats.find((c) => c.slug === "electrical") ?? cats[0];
      setForm((f) => ({
        ...f,
        departmentId:
          depts.find((d) => d.slug === "maintenance")?.id ?? depts[0]?.id ?? "",
        locationId: locs[0]?.id ?? "",
        categoryId: defaultCat?.id ?? "",
      }));
    });
  }, [repos]);

  const applyAiResult = (result: AiIngestionResult) => {
    const dept = departments.find((d) => d.slug === result.departmentSlug);
    const loc = locations.find((l) => l.name === result.locationName);
    setForm((f) => ({
      ...f,
      name: result.name,
      manufacturer: result.manufacturer,
      barcode: result.barcode ?? f.barcode,
      departmentId: dept?.id ?? f.departmentId,
      locationId: loc?.id ?? f.locationId,
    }));
    setAiUsed(true);
  };

  const handlePhoto = async (file: File) => {
    setProcessing(true);
    try {
      const result = await repos.ai.ingestImage(file);
      applyAiResult(result);
    } finally {
      setProcessing(false);
    }
  };

  const handleSave = async () => {
    if (
      !form.name ||
      !form.barcode ||
      !form.categoryId ||
      !form.subcategoryId ||
      !currentUser
    )
      return;
    setSaving(true);
    try {
      await repos.inventory.createItem({
        name: form.name,
        manufacturer: form.manufacturer,
        barcode: form.barcode,
        quantity: parseInt(form.quantity, 10) || 0,
        departmentId: form.departmentId,
        locationId: form.locationId,
        categoryId: form.categoryId,
        subcategoryId: form.subcategoryId,
        imageUrl: DEFAULT_ITEM_IMAGE,
        metadata: aiUsed ? { notes: "Added via AI photo" } : {},
      });
      router.push("/inventory");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell title="Add Item">
      <div className="space-y-4 md:grid md:grid-cols-2 md:gap-6 md:space-y-0">
        <Card className="mb-4 border-dashed border-teal-300 bg-teal-50 md:col-span-2">
        <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
          <Sparkles className="h-8 w-8 text-teal-600" />
          <p className="font-semibold">AI Photo Ingestion</p>
          <p className="text-sm text-slate-600">
            Take a photo of the product label to auto-fill fields
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handlePhoto(file);
            }}
          />
          <Button
            onClick={() => fileRef.current?.click()}
            disabled={processing}
          >
            {processing ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Camera className="mr-2 h-5 w-5" />
                Take Photo
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-4 md:contents">
        <div className="md:col-span-2">
          <CategoryPicker
            categoryId={form.categoryId}
            subcategoryId={form.subcategoryId}
            onCategoryChange={(categoryId) =>
              setForm((f) => ({
                ...f,
                categoryId,
                subcategoryId: "",
              }))
            }
            onSubcategoryChange={(subcategoryId) =>
              setForm((f) => ({ ...f, subcategoryId }))
            }
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Name</label>
          <Input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="9V Door Lock Battery"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Manufacturer</label>
          <Input
            value={form.manufacturer}
            onChange={(e) =>
              setForm({ ...form, manufacturer: e.target.value })
            }
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Barcode</label>
          <Input
            value={form.barcode}
            onChange={(e) => setForm({ ...form, barcode: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">
            Starting quantity
          </label>
          <Input
            type="number"
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
          />
        </div>

        <div className="md:col-span-2">
          <label className="mb-2 block text-sm font-medium">Location</label>
          <div className="flex flex-wrap gap-2">
            {locations.map((loc) => (
              <Button
                key={loc.id}
                variant={form.locationId === loc.id ? "default" : "outline"}
                size="sm"
                onClick={() => setForm({ ...form, locationId: loc.id })}
              >
                {loc.name}
              </Button>
            ))}
          </div>
        </div>

        <Button
          size="lg"
          className="w-full md:col-span-2"
          onClick={handleSave}
          disabled={
            !form.name ||
            !form.barcode ||
            !form.categoryId ||
            !form.subcategoryId ||
            saving
          }
        >
          {saving ? "Saving..." : "Save Item"}
        </Button>
      </div>
      </div>
    </AppShell>
  );
}
