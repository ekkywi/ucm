const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3847";

export type ReportSummary = {
  id: string;
  documentCode: string;
  periodLabel: string;
  sourceFilename: string;
  sourceServer: string | null;
  importedAt: string;
  totalComputers: number;
  compliant: number;
  compliantNotes: number;
  nonCompliant: number;
  exceptionCount: number;
  compliancePct: number;
  failedComputers: number;
  neededComputers: number;
};

export type ComplianceItem = {
  id: string;
  computerName: string;
  needed: number;
  installed: number;
  failed: number;
  noStatus: number;
  status: string;
  priority: string;
  action: string;
  targetDate: string;
  note: string;
  pic: string;
};

export type ReportDetail = {
  id: string;
  documentCode: string;
  periodLabel: string;
  sourceFilename: string;
  sourceServer: string | null;
  computerGroup: string | null;
  collectedAt: string | null;
  importedAt: string;
  summary: {
    totalComputers: number;
    compliant: number;
    compliantWithNotes: number;
    nonCompliant: number;
    exception: number;
    compliancePercent: number;
    failedComputers: number;
    neededComputers: number;
  };
  items: ComplianceItem[];
};

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    let message = text;
    try {
      message = JSON.parse(text)?.message ?? text;
    } catch {
      /* keep text */
    }
    throw new Error(Array.isArray(message) ? message.join(", ") : message || res.statusText);
  }
  return res.json() as Promise<T>;
}

export async function listReports(): Promise<ReportSummary[]> {
  return handle(await fetch(`${API_URL}/api/reports`, { cache: "no-store" }));
}

export async function getReport(id: string): Promise<ReportDetail> {
  return handle(await fetch(`${API_URL}/api/reports/${id}`, { cache: "no-store" }));
}

export async function importReport(file: File): Promise<ReportDetail> {
  const body = new FormData();
  body.append("file", file);
  return handle(
    await fetch(`${API_URL}/api/reports/import`, {
      method: "POST",
      body,
    }),
  );
}

export function downloadUrl(id: string) {
  return `${API_URL}/api/reports/${id}/download`;
}
