import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { buildSnapshot } from '@ucm/compliance';
import { promises as fs } from 'fs';
import * as path from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { parseWsusTabularWorkbook } from '../ingestion/wsus-tabular.parser';
import { generateComplianceWorkbook } from './report-excel.generator';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private reportDir() {
    return (
      this.config.get<string>('REPORT_DIR') ??
      path.join(process.cwd(), 'storage', 'reports')
    );
  }

  private periodLabelFromDate(d = new Date()) {
    return d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  }

  private documentCode(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `WU-COMP-${y}-${m}`;
  }

  async importTabular(file: Express.Multer.File) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('File Excel wajib diunggah');
    }
    if (!/\.xlsx$/i.test(file.originalname)) {
      throw new BadRequestException('Hanya file .xlsx yang didukung');
    }

    const parsed = await parseWsusTabularWorkbook(file.buffer);
    const snapshot = buildSnapshot(
      parsed.metrics,
      { referenceDate: new Date().toISOString() },
      {
        collectedAt: parsed.collectedAt,
        sourceServer: parsed.sourceServer,
        computerGroup: parsed.computerGroup,
      },
    );

    const now = new Date();
    const documentCode = this.documentCode(now);
    const periodLabel = this.periodLabelFromDate(now);

    const workbook = await generateComplianceWorkbook(snapshot, {
      documentCode,
      periodLabel,
      sourceFilename: file.originalname,
    });

    await fs.mkdir(this.reportDir(), { recursive: true });
    const filename = `${documentCode}_${Date.now()}.xlsx`;
    const reportPath = path.join(this.reportDir(), filename);
    await fs.writeFile(reportPath, workbook);

    const report = await this.prisma.complianceReport.create({
      data: {
        documentCode,
        periodLabel,
        sourceFilename: file.originalname,
        sourceServer: snapshot.sourceServer,
        computerGroup: snapshot.computerGroup,
        collectedAt: snapshot.collectedAt,
        totalComputers: snapshot.summary.totalComputers,
        compliant: snapshot.summary.compliant,
        compliantNotes: snapshot.summary.compliantWithNotes,
        nonCompliant: snapshot.summary.nonCompliant,
        exceptionCount: snapshot.summary.exception,
        compliancePct: snapshot.summary.compliancePercent,
        failedComputers: snapshot.summary.failedComputers,
        neededComputers: snapshot.summary.neededComputers,
        reportPath,
        items: {
          create: snapshot.items.map((item) => ({
            computerName: item.computerName,
            needed: item.needed,
            installed: item.installed,
            failed: item.failed,
            noStatus: item.noStatus,
            status: item.status,
            priority: item.priority,
            action: item.action,
            targetDate: item.targetDate,
            note: item.note,
            pic: item.pic,
          })),
        },
      },
      include: { items: true },
    });

    return this.toDto(report);
  }

  async list() {
    const reports = await this.prisma.complianceReport.findMany({
      orderBy: { importedAt: 'desc' },
      select: {
        id: true,
        documentCode: true,
        periodLabel: true,
        sourceFilename: true,
        sourceServer: true,
        importedAt: true,
        totalComputers: true,
        compliant: true,
        compliantNotes: true,
        nonCompliant: true,
        exceptionCount: true,
        compliancePct: true,
        failedComputers: true,
        neededComputers: true,
      },
    });
    return reports;
  }

  async getOne(id: string) {
    const report = await this.prisma.complianceReport.findUnique({
      where: { id },
      include: { items: { orderBy: { computerName: 'asc' } } },
    });
    if (!report) throw new NotFoundException('Report tidak ditemukan');
    return this.toDto(report);
  }

  async getDownloadPath(id: string) {
    const report = await this.prisma.complianceReport.findUnique({
      where: { id },
    });
    if (!report) throw new NotFoundException('Report tidak ditemukan');
    if (!report.reportPath) {
      throw new NotFoundException('File laporan belum tersedia');
    }
    try {
      await fs.access(report.reportPath);
    } catch {
      throw new NotFoundException('File laporan tidak ditemukan di storage');
    }
    return {
      path: report.reportPath,
      filename: `${report.documentCode}_Laporan_Compliance_Windows_Update.xlsx`,
    };
  }

  private toDto(
    report: Awaited<
      ReturnType<PrismaService['complianceReport']['findUniqueOrThrow']>
    > & { items?: Array<Record<string, unknown>> },
  ) {
    return {
      id: report.id,
      documentCode: report.documentCode,
      periodLabel: report.periodLabel,
      sourceFilename: report.sourceFilename,
      sourceServer: report.sourceServer,
      computerGroup: report.computerGroup,
      collectedAt: report.collectedAt,
      importedAt: report.importedAt,
      summary: {
        totalComputers: report.totalComputers,
        compliant: report.compliant,
        compliantWithNotes: report.compliantNotes,
        nonCompliant: report.nonCompliant,
        exception: report.exceptionCount,
        compliancePercent: report.compliancePct,
        failedComputers: report.failedComputers,
        neededComputers: report.neededComputers,
      },
      items: report.items ?? [],
    };
  }
}
