import Link from "next/link";
import { UploadPanel } from "@/components/upload-panel";
import { listReports } from "@/lib/api";

export const dynamic = "force-dynamic";

function formatDate(value: string) {
  return new Date(value).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });
}

export default async function HomePage() {
  let reports: Awaited<ReturnType<typeof listReports>> = [];
  let loadError: string | null = null;
  try {
    reports = await listReports();
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : "API belum dapat dihubungi. Pastikan apps/api berjalan.";
  }

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <p className="text-sm font-medium uppercase tracking-[0.14em] text-[var(--teal)]">
          Windows Update Compliance
        </p>
        <h1 className="max-w-3xl font-[family-name:var(--font-display)] text-4xl font-semibold leading-tight text-[var(--ink)]">
          Update Compliance Manager
        </h1>
        <p className="max-w-2xl text-[var(--muted)]">
          Tool operasional untuk mengimpor report WSUS, menyimpan history
          compliance, dan mengunduh evidence laporan standar untuk sertifikasi.
        </p>
      </section>

      <UploadPanel />

      <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-6 shadow-sm">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold">
              History Report
            </h2>
            <p className="text-sm text-[var(--muted)]">
              Snapshot yang sudah disimpan di PostgreSQL
            </p>
          </div>
        </div>

        {loadError ? (
          <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {loadError}
          </p>
        ) : reports.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            Belum ada report. Upload Computers Tabular Report untuk membuat
            snapshot pertama.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-[var(--line)] text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2 font-medium">Dokumen</th>
                  <th className="px-2 py-2 font-medium">Periode</th>
                  <th className="px-2 py-2 font-medium">Imported</th>
                  <th className="px-2 py-2 font-medium">PC</th>
                  <th className="px-2 py-2 font-medium">Compliant %</th>
                  <th className="px-2 py-2 font-medium">Non-comp</th>
                  <th className="px-2 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id} className="border-b border-[var(--line)]/70">
                    <td className="px-2 py-3 font-medium">{r.documentCode}</td>
                    <td className="px-2 py-3">{r.periodLabel}</td>
                    <td className="px-2 py-3 text-[var(--muted)]">
                      {formatDate(r.importedAt)} WIB
                    </td>
                    <td className="px-2 py-3">{r.totalComputers}</td>
                    <td className="px-2 py-3">{r.compliancePct}%</td>
                    <td className="px-2 py-3">{r.nonCompliant}</td>
                    <td className="px-2 py-3 text-right">
                      <Link
                        href={`/reports/${r.id}`}
                        className="font-medium text-[var(--teal)] hover:underline"
                      >
                        Buka
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
