"use client";

import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface BarcodeScannerProps {
  open: boolean;
  onClose: () => void;
  onScan: (barcode: string) => void;
}

export function BarcodeScanner({ open, onClose, onScan }: BarcodeScannerProps) {
  const [manualCode, setManualCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const readerId = "barcode-reader";

  useEffect(() => {
    if (!open) return;

    let mounted = true;
    const start = async () => {
      try {
        setError(null);
        setScanning(true);
        const scanner = new Html5Qrcode(readerId);
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 150 } },
          (decoded) => {
            if (mounted) {
              onScan(decoded);
              onClose();
            }
          },
          () => {}
        );
      } catch {
        if (mounted) {
          setError("Camera unavailable. Enter barcode manually below.");
          setScanning(false);
        }
      }
    };

    start();

    return () => {
      mounted = false;
      const scanner = scannerRef.current;
      if (scanner?.isScanning) {
        scanner.stop().catch(() => {});
      }
      scannerRef.current = null;
      setScanning(false);
    };
  }, [open, onScan, onClose]);

  const handleManual = () => {
    if (manualCode.trim()) {
      onScan(manualCode.trim());
      setManualCode("");
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="pb-8">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Scan Barcode
          </DialogTitle>
        </DialogHeader>

        <div
          id={readerId}
          className="mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-2xl bg-slate-900"
        />

        {error && (
          <p className="text-center text-sm text-amber-700">{error}</p>
        )}

        {!scanning && !error && (
          <p className="text-center text-sm text-slate-500">
            Starting camera...
          </p>
        )}

        <div className="mt-4 space-y-3">
          <p className="text-sm font-medium text-slate-600">Or enter manually:</p>
          <div className="flex gap-2">
            <Input
              placeholder="BAR-9V-001"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleManual()}
            />
            <Button onClick={handleManual} disabled={!manualCode.trim()}>
              Go
            </Button>
          </div>
        </div>

        <Button variant="ghost" className="mt-2 w-full" onClick={onClose}>
          <X className="mr-2 h-4 w-4" />
          Cancel
        </Button>
      </DialogContent>
    </Dialog>
  );
}
