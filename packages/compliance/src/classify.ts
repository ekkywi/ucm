import type {
  ClassifyOptions,
  ComplianceItem,
  ComplianceSnapshotResult,
  ComplianceStatus,
  ComplianceSummary,
  ComputerMetrics,
  Priority,
} from "./types";

function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate);
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function classifyComputer(
  metrics: ComputerMetrics,
  options: ClassifyOptions = {},
): ComplianceItem {
  const referenceDate = options.referenceDate ?? new Date().toISOString();
  const { computerName, needed, installed, failed, noStatus } = metrics;

  let status: ComplianceStatus;
  let priority: Priority;
  let action: string;
  let targetDate: string;
  let note: string;

  if (failed > 0) {
    status = "Non-compliant";
    priority = "Tinggi";
    action = `Perbaiki Failed (${failed})`;
    if (needed > 0) action += ` + install Needed (${needed})`;
    targetDate = addDays(referenceDate, 7);
    note = "Terdapat update gagal terpasang";
    if (noStatus >= 100) note += "; No Status tinggi";
  } else if (noStatus >= 100 || (installed === 0 && noStatus > 0)) {
    status = "Exception / Investigasi";
    priority = "Tinggi";
    action = "Cek koneksi/policy WSUS & status report klien";
    targetDate = addDays(referenceDate, 7);
    note = "Status WSUS tidak valid / No Status penuh";
  } else if (needed > 0) {
    status = "Non-compliant";
    priority = "Sedang";
    action = `Install update Needed (${needed})`;
    targetDate = addDays(referenceDate, 9);
    note = noStatus > 0 ? `No Status = ${noStatus}` : "-";
  } else if (noStatus > 0) {
    status = "Compliant dengan catatan";
    priority = "Rendah";
    action = `Pantau No Status (${noStatus})`;
    targetDate = addDays(referenceDate, 9);
    note = "Needed/Failed = 0; pantau pelaporan status";
  } else {
    status = "Compliant";
    priority = "-";
    action = "-";
    targetDate = "-";
    note = "-";
  }

  return {
    computerName,
    needed,
    installed,
    failed,
    noStatus,
    status,
    priority,
    action,
    targetDate,
    note,
    pic: "IT",
  };
}

export function summarize(items: ComplianceItem[]): ComplianceSummary {
  const compliant = items.filter((i) => i.status === "Compliant").length;
  const compliantWithNotes = items.filter(
    (i) => i.status === "Compliant dengan catatan",
  ).length;
  const nonCompliant = items.filter((i) => i.status === "Non-compliant").length;
  const exception = items.filter(
    (i) => i.status === "Exception / Investigasi",
  ).length;
  const totalComputers = items.length;
  const compliancePercent =
    totalComputers === 0
      ? 0
      : Math.round((compliant / totalComputers) * 1000) / 10;

  return {
    totalComputers,
    compliant,
    compliantWithNotes,
    nonCompliant,
    exception,
    compliancePercent,
    failedComputers: items.filter((i) => i.failed > 0).length,
    neededComputers: items.filter((i) => i.needed > 0).length,
  };
}

export function buildSnapshot(
  metrics: ComputerMetrics[],
  options: ClassifyOptions = {},
  meta: {
    collectedAt?: string;
    sourceServer?: string;
    computerGroup?: string;
  } = {},
): ComplianceSnapshotResult {
  const items = metrics.map((m) => classifyComputer(m, options));
  return {
    summary: summarize(items),
    items,
    collectedAt: meta.collectedAt,
    sourceServer: meta.sourceServer,
    computerGroup: meta.computerGroup,
  };
}

export function priorityRank(priority: Priority): number {
  switch (priority) {
    case "Tinggi":
      return 0;
    case "Sedang":
      return 1;
    case "Rendah":
      return 2;
    default:
      return 3;
  }
}

export function sortForAction(items: ComplianceItem[]): ComplianceItem[] {
  return [...items].sort((a, b) => {
    const pr = priorityRank(a.priority) - priorityRank(b.priority);
    if (pr !== 0) return pr;
    if (b.failed !== a.failed) return b.failed - a.failed;
    if (b.needed !== a.needed) return b.needed - a.needed;
    return b.noStatus - a.noStatus;
  });
}
