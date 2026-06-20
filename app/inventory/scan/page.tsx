"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { BarcodeScanner } from "@/components/features/barcode-scanner";
import { useRepos } from "@/lib/api";

export default function ScanPage() {
  const router = useRouter();
  const repos = useRepos();
  const [scannerOpen, setScannerOpen] = useState(true);

  const handleScan = async (barcode: string) => {
    const item = await repos.inventory.getItemByBarcode(barcode);
    if (item) {
      router.push(`/inventory/${item.id}?adjust=1`);
    } else {
      router.push(`/more/add-item?barcode=${encodeURIComponent(barcode)}`);
    }
  };

  return (
    <AppShell title="Scan Item">
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-lg font-medium text-slate-700">
          Point camera at barcode
        </p>
        <p className="mt-2 text-sm text-slate-500">
          Scan a bin label to adjust stock in 3 taps
        </p>
      </div>

      <BarcodeScanner
        open={scannerOpen}
        onClose={() => {
          setScannerOpen(false);
          router.push("/inventory");
        }}
        onScan={handleScan}
      />
    </AppShell>
  );
}
