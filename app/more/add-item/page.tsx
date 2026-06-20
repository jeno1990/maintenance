import { Suspense } from "react";
import { AddItemForm } from "./add-item-form";

export default function AddItemPage() {
  return (
    <Suspense fallback={<p className="p-8 text-center text-slate-500">Loading...</p>}>
      <AddItemForm />
    </Suspense>
  );
}
