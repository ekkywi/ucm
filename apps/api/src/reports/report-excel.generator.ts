import * as ExcelJS from 'exceljs';
import {
  sortForAction,
  type ComplianceItem,
  type ComplianceSnapshotResult,
} from '@ucm/compliance';

function fillHeader(cell: ExcelJS.Cell, text: string) {
  cell.value = text;
  cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, name: 'Calibri', size: 11 };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E79' } };
  cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
}

function statusFill(status: string): ExcelJS.Fill {
  const map: Record<string, string> = {
    Compliant: 'FFC6EFCE',
    'Compliant dengan catatan': 'FFFFEB9C',
    'Non-compliant': 'FFFFC7CE',
    'Exception / Investigasi': 'FFF4B183',
  };
  return {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: map[status] ?? 'FFFFFFFF' },
  };
}

export async function generateComplianceWorkbook(
  snapshot: ComplianceSnapshotResult,
  meta: {
    documentCode: string;
    periodLabel: string;
    sourceFilename: string;
  },
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'UCM';
  wb.created = new Date();

  const summary = wb.addWorksheet('1. Ringkasan Eksekutif');
  summary.getColumn(1).width = 2;
  summary.getColumn(2).width = 32;
  summary.getColumn(3).width = 36;
  summary.getColumn(4).width = 18;
  summary.getColumn(5).width = 18;
  summary.getColumn(6).width = 18;
  summary.getColumn(7).width = 42;

  summary.mergeCells('B2:G2');
  summary.getCell('B2').value = 'LAPORAN COMPLIANCE WINDOWS UPDATE';
  summary.getCell('B2').font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 16, name: 'Calibri' };
  summary.getCell('B2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E79' } };
  summary.getCell('B2').alignment = { horizontal: 'center', vertical: 'middle' };

  summary.mergeCells('B3:G3');
  summary.getCell('B3').value = 'Update Compliance Manager (UCM) — Evidence Sertifikasi';
  summary.getCell('B3').font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  summary.getCell('B3').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2E75B6' } };

  const info: Array<[string, string]> = [
    ['Periode laporan', meta.periodLabel],
    ['Dokumen', meta.documentCode],
    ['Sumber data', `WSUS Computers Tabular Report (${meta.sourceFilename})`],
    ['Server WSUS', snapshot.sourceServer ?? '-'],
    ['Computer group', snapshot.computerGroup ?? '-'],
    ['Tanggal pengumpulan data', snapshot.collectedAt ?? '-'],
    ['Versi', '1.0'],
  ];
  summary.getCell('B5').value = 'INFORMASI DOKUMEN';
  fillHeader(summary.getCell('B5'), 'INFORMASI DOKUMEN');
  summary.mergeCells('B5:C5');
  info.forEach(([k, v], i) => {
    const row = 6 + i;
    summary.getCell(row, 2).value = k;
    summary.getCell(row, 2).font = { bold: true };
    summary.getCell(row, 3).value = v;
  });

  const s = snapshot.summary;
  summary.getCell('B14').value = 'RINGKASAN COMPLIANCE';
  fillHeader(summary.getCell('B14'), 'RINGKASAN COMPLIANCE');
  summary.mergeCells('B14:C14');
  const metrics: Array<[string, string | number]> = [
    ['Total komputer in-scope', s.totalComputers],
    ['Compliant', s.compliant],
    ['Compliant dengan catatan', s.compliantWithNotes],
    ['Non-compliant', s.nonCompliant],
    ['Exception / Investigasi', s.exception],
    ['Persentase Compliant (ketat)', `${s.compliancePercent}%`],
    ['PC dengan Failed > 0', s.failedComputers],
    ['PC dengan Needed > 0', s.neededComputers],
  ];
  metrics.forEach(([k, v], i) => {
    const row = 15 + i;
    summary.getCell(row, 2).value = k;
    summary.getCell(row, 3).value = v;
  });

  summary.getCell('B25').value = 'PRIORITAS TINDAK LANJUT';
  fillHeader(summary.getCell('B25'), 'PRIORITAS TINDAK LANJUT');
  summary.mergeCells('B25:G25');
  const headers = ['No', 'Computer Name', 'Status', 'Prioritas', 'N/F/NS', 'Tindak Lanjut'];
  headers.forEach((h, i) => fillHeader(summary.getCell(26, 2 + i), h));

  const priorities = sortForAction(
    snapshot.items.filter((i) => i.status !== 'Compliant'),
  );
  priorities.forEach((item, idx) => {
    const row = 27 + idx;
    const vals = [
      idx + 1,
      item.computerName,
      item.status,
      item.priority,
      `N=${item.needed} / F=${item.failed} / NS=${item.noStatus}`,
      item.action,
    ];
    vals.forEach((v, i) => {
      const cell = summary.getCell(row, 2 + i);
      cell.value = v;
      if (i === 2) cell.fill = statusFill(item.status);
    });
  });

  const detail = wb.addWorksheet('2. Detail Compliance');
  detail.columns = [
    { header: 'No', key: 'no', width: 5 },
    { header: 'Computer Name', key: 'computerName', width: 30 },
    { header: 'Needed', key: 'needed', width: 10 },
    { header: 'Installed / N/A', key: 'installed', width: 14 },
    { header: 'Failed', key: 'failed', width: 10 },
    { header: 'No Status', key: 'noStatus', width: 11 },
    { header: 'Status Compliance', key: 'status', width: 24 },
    { header: 'Prioritas', key: 'priority', width: 10 },
    { header: 'Tindak Lanjut', key: 'action', width: 42 },
    { header: 'Target Selesai', key: 'targetDate', width: 14 },
    { header: 'PIC', key: 'pic', width: 8 },
    { header: 'Keterangan', key: 'note', width: 40 },
  ];
  detail.getRow(1).eachCell((cell) => fillHeader(cell, String(cell.value)));
  snapshot.items.forEach((item: ComplianceItem, idx) => {
    const row = detail.addRow({
      no: idx + 1,
      ...item,
    });
    row.getCell('status').fill = statusFill(item.status);
  });

  const exception = wb.addWorksheet('3. Exception Register');
  exception.addRow(['EXCEPTION REGISTER — WINDOWS UPDATE COMPLIANCE']);
  exception.mergeCells('A1:H1');
  fillHeader(exception.getCell('A1'), 'EXCEPTION REGISTER — WINDOWS UPDATE COMPLIANCE');
  const exHeaders = [
    'No',
    'Computer Name',
    'Jenis',
    'Alasan',
    'Disetujui Oleh',
    'Mulai',
    'Berakhir',
    'Status',
  ];
  exception.addRow(exHeaders);
  exception.getRow(2).eachCell((cell) => fillHeader(cell, String(cell.value)));
  const exceptions = snapshot.items.filter(
    (i) => i.status === 'Exception / Investigasi',
  );
  if (exceptions.length === 0) {
    exception.addRow(['Tidak ada exception pada periode ini.']);
  } else {
    exceptions.forEach((item, idx) => {
      exception.addRow([
        idx + 1,
        item.computerName,
        'Investigasi status WSUS',
        item.note,
        '(isi nama approver)',
        snapshot.collectedAt ?? '-',
        item.targetDate,
        'Open',
      ]);
    });
  }

  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}
