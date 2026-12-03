"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { importReport } from "@/lib/api";

export function UploadPanel() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Pilih file Computers Tabular Report (.xlsx) terlebih dahulu.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const report = await importReport(file);
      router.push(`/reports/${report.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengimpor report");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-6 shadow-sm"
    >
      <div className="mb-4 flex items-start gap-3">
        <div className="rounded-xl bg-[var(--teal-soft)] p-3 text-[var(--teal)]">
          <Upload className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold">
            Import WSUS Tabular Report
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Upload export <strong>Computers Tabular Report</strong> dari WSUS
            Console. UCM akan menghitung status compliance, menyimpan snapshot,
            dan menyiapkan file laporan standar.
          </p>
        </div>
      </div>

      <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-teal-700/30 bg-white/70 px-4 py-8 text-center hover:bg-white">
        <input
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="hidden"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <span className="text-sm font-medium text-[var(--ink)]">
          {file ? file.name : "Klik untuk memilih file .xlsx"}
        </span>
        <span className="mt-1 text-xs text-[var(--muted)]">Maksimal 25 MB</span>
      </label>

      {error ? (
        <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex justify-end">
        <Button type="submit" disabled={loading}>
          {loading ? "Memproses…" : "Import & Generate"}
        </Button>
      </div>
    </form>
  );
}
