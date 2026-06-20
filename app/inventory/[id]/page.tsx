import { Suspense } from "react";
import { ItemDetail } from "./item-detail";

export default function ItemDetailPage() {
  return (
    <Suspense fallback={<p className="p-8 text-center text-slate-500">Loading...</p>}>
      <ItemDetail />
    </Suspense>
  );
}
