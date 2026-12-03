import * as ExcelJS from 'exceljs';
import type { ComputerMetrics } from '@ucm/compliance';

export interface ParsedWsusTabular {
  metrics: ComputerMetrics[];
  collectedAt?: string;
  sourceServer?: string;
  computerGroup?: string;
}

function cellText(value: ExcelJS.CellValue): string {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value).trim();
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    const rich = value as { text?: string; richText?: { text: string }[]; result?: string | number };
    if (rich.text) return String(rich.text).trim();
    if (rich.result != null) return String(rich.result).trim();
    if (Array.isArray(rich.richText)) return rich.richText.map((t) => t.text).join('').trim();
  }
  return String(value).trim();
}

function toInt(value: ExcelJS.CellValue): number {
  const text = cellText(value).replace(/,/g, '');
  if (!text) return 0;
  const n = Number(text);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

/**
 * Adapter: WSUS Computers Tabular Report (.xlsx) -> ComputerMetrics[]
 * Tolerates the non-standard WSUS report layout (headers not always in column A).
 */
export async function parseWsusTabularWorkbook(
  buffer: Buffer,
): Promise<ParsedWsusTabular> {
  const workbook = new ExcelJS.Workbook();
  // exceljs typings accept Buffer via any cast for Node buffer
  await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new Error('Workbook tidak memiliki sheet');
  }

  let headerRowNumber = -1;
  const colMap: Record<string, number> = {};

  sheet.eachRow((row, rowNumber) => {
    if (headerRowNumber !== -1) return;
    const values: string[] = [];
    row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      const text = cellText(cell.value);
      values.push(text);
      const key = text.toLowerCase();
      if (key === 'computer name') colMap.computerName = colNumber;
      if (key === 'needed') colMap.needed = colNumber;
      if (key === 'installed/not applicable' || key === 'installed / not applicable') {
        colMap.installed = colNumber;
      }
      if (key === 'failed') colMap.failed = colNumber;
      if (key === 'no status') colMap.noStatus = colNumber;
    });
    if (colMap.computerName && colMap.needed && colMap.failed) {
      headerRowNumber = rowNumber;
    }
  });

  if (headerRowNumber === -1) {
    throw new Error(
      'Header Computers Tabular Report tidak ditemukan. Pastikan file adalah export WSUS Computers Tabular Report.',
    );
  }

  const metrics: ComputerMetrics[] = [];
  let collectedAt: string | undefined;
  let sourceServer: string | undefined;
  let computerGroup: string | undefined;

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber <= headerRowNumber) return;

    const label = cellText(row.getCell(colMap.computerName - 2 >= 1 ? 5 : 1).value);
    // Prefer mapped computer name column
    const name = cellText(row.getCell(colMap.computerName).value);
    const leftLabel = cellText(row.getCell(5).value) || cellText(row.getCell(1).value);

    if (/^report options$/i.test(leftLabel) || /^report type:/i.test(leftLabel)) {
      return;
    }
    if (/^classifications:/i.test(leftLabel)) return;
    if (/^products:/i.test(leftLabel)) return;
    if (/^computer groups:/i.test(leftLabel)) {
      computerGroup = cellText(row.getCell(7).value) || cellText(row.getCell(6).value) || undefined;
      return;
    }
    if (/^status:/i.test(leftLabel)) return;
    if (/^downstream servers:/i.test(leftLabel)) return;
    if (/^report data collected:/i.test(leftLabel)) {
      collectedAt = cellText(row.getCell(7).value) || cellText(row.getCell(6).value) || undefined;
      return;
    }
    if (/^server used for reporting data:/i.test(leftLabel)) {
      sourceServer = cellText(row.getCell(7).value) || cellText(row.getCell(6).value) || undefined;
      return;
    }

    if (!name || /^computer name$/i.test(name)) return;
    // Skip metadata-looking rows without numeric needed
    const neededRaw = cellText(row.getCell(colMap.needed).value);
    if (neededRaw === '' && !name.includes('.')) return;

    // Heuristic: computer rows usually look like hostnames
    if (!name.includes('.') && !/[a-z]/i.test(name)) return;

    metrics.push({
      computerName: name,
      needed: toInt(row.getCell(colMap.needed).value),
      installed: colMap.installed ? toInt(row.getCell(colMap.installed).value) : 0,
      failed: toInt(row.getCell(colMap.failed).value),
      noStatus: colMap.noStatus ? toInt(row.getCell(colMap.noStatus).value) : 0,
    });

    void label;
  });

  // Deduplicate by computer name keeping first
  const seen = new Set<string>();
  const unique = metrics.filter((m) => {
    const key = m.computerName.toLowerCase();
    if (seen.has(key)) return false;
    // Filter obvious non-hosts that slipped through
    if (/^(report|status|products|classifications)/i.test(m.computerName)) return false;
    seen.add(key);
    return true;
  });

  if (unique.length === 0) {
    throw new Error('Tidak ada data komputer yang berhasil diparse dari file.');
  }

  return { metrics: unique, collectedAt, sourceServer, computerGroup };
}
