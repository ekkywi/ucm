import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/status-badge";
import { downloadUrl, getReport } from "@/lib/api";

export const dynamic = "force-dynamic";

function formatDate(value: string) {
  return new Date(value).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });
}

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let report: Awaited<ReturnType<typeof getReport>>;
  try {
    report = await getReport(id);
  } catch {
    notFound();
  }

  const s = report.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/" className="text-sm text-[var(--teal)] hover:underline">
            ← Kembali ke dashboard
          </Link>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold">
            {report.documentCode}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {report.periodLabel} · diimpor {formatDate(report.importedAt)} WIB
          </p>
          <p className="text-sm text-[var(--muted)]">
            Sumber: {report.sourceFilename}
            {report.sourceServer ? ` · ${report.sourceServer}` : ""}
          </p>
        </div>
        <a
          href={downloadUrl(report.id)}
          className="inline-flex h-10 items-center rounded-md bg-teal-800 px-4 text-sm font-medium text-white hover:bg-teal-900"
        >
          Download laporan Excel
        </a>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Total PC", s.totalComputers],
          ["Compliant %", `${s.compliancePercent}%`],
          ["Non-compliant", s.nonCompliant],
          ["Exception", s.exception],
        ].map(([label, value]) => (
          <div
            key={String(label)}
            className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4"
          >
            <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
              {label}
            </p>
            <p className="mt-1 text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 shadow-sm">
        <h2 className="mb-3 font-[family-name:var(--font-display)] text-xl font-semibold">
          Detail Compliance
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-[var(--line)] text-[var(--muted)]">
              <tr>
                <th className="px-2 py-2 font-medium">Computer</th>
                <th className="px-2 py-2 font-medium">Needed</th>
                <th className="px-2 py-2 font-medium">Failed</th>
                <th className="px-2 py-2 font-medium">No Status</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 font-medium">Prioritas</th>
                <th className="px-2 py-2 font-medium">Tindak Lanjut</th>
              </tr>
            </thead>
            <tbody>
              {report.items.map((item) => (
                <tr key={item.id} className="border-b border-[var(--line)]/70">
                  <td className="px-2 py-2 font-medium">{item.computerName}</td>
                  <td className="px-2 py-2">{item.needed}</td>
                  <td className="px-2 py-2">{item.failed}</td>
                  <td className="px-2 py-2">{item.noStatus}</td>
                  <td className="px-2 py-2">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-2 py-2">{item.priority}</td>
                  <td className="px-2 py-2 text-[var(--muted)]">{item.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
