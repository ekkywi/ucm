export type ComplianceStatus =
  | "Compliant"
  | "Compliant dengan catatan"
  | "Non-compliant"
  | "Exception / Investigasi";

export type Priority = "Tinggi" | "Sedang" | "Rendah" | "-";

export interface ComputerMetrics {
  computerName: string;
  needed: number;
  installed: number;
  failed: number;
  noStatus: number;
}

export interface ComplianceItem extends ComputerMetrics {
  status: ComplianceStatus;
  priority: Priority;
  action: string;
  targetDate: string;
  note: string;
  pic: string;
}

export interface ComplianceSummary {
  totalComputers: number;
  compliant: number;
  compliantWithNotes: number;
  nonCompliant: number;
  exception: number;
  compliancePercent: number;
  failedComputers: number;
  neededComputers: number;
}

export interface ComplianceSnapshotResult {
  summary: ComplianceSummary;
  items: ComplianceItem[];
  collectedAt?: string;
  sourceServer?: string;
  computerGroup?: string;
}

export interface ClassifyOptions {
  /** ISO date string used when generating default target dates */
  referenceDate?: string;
}
