import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { HEAT_TREATMENT_GAPS } from '../data/heat-treatment-gaps.data';
import { HeatTreatmentGapDto } from '../dto/heat-treatment-gap.dto';
import { HeatTreatmentCatalogService } from './heat-treatment-catalog.service';

/**
 * Gap report seeded with G1–G10 from the plan.
 * Writes under `tmp/reports/heat-treatment/` when requested.
 */
@Injectable()
export class HeatTreatmentGapReportService {
  constructor(private readonly catalog: HeatTreatmentCatalogService) {}

  listGaps(): HeatTreatmentGapDto[] {
    return HEAT_TREATMENT_GAPS.map((g) => ({ ...g }));
  }

  /**
   * Build a markdown summary and write it to tmp/reports.
   * Returns the absolute path of the written file.
   */
  writeReport(): string {
    const catalog = this.catalog.listAll();
    const lines: string[] = [
      '# Heat-treatment data gap report',
      '',
      `Generated: ${new Date().toISOString()}`,
      '',
      `Promoted dataset records: **${catalog.total}** (core is empty until sourced data is wired).`,
      '',
      '| Id | Priority | Status | Title | Closing action |',
      '|---|---|---|---|---|',
    ];
    for (const gap of HEAT_TREATMENT_GAPS) {
      lines.push(
        `| ${gap.id} | ${gap.priority} | ${gap.status} | ${gap.title} | ${gap.closingAction} |`,
      );
    }
    lines.push('', '## Details', '');
    for (const gap of HEAT_TREATMENT_GAPS) {
      lines.push(`### ${gap.id} — ${gap.title}`);
      lines.push('');
      lines.push(`- Why it matters: ${gap.whyItMatters}`);
      lines.push(`- Closing action: ${gap.closingAction}`);
      lines.push(`- Priority: ${gap.priority}`);
      lines.push(`- Status: ${gap.status}`);
      lines.push('');
    }
    const reportDir = this.resolveReportDir();
    fs.mkdirSync(reportDir, { recursive: true });
    const outPath = path.join(reportDir, 'gaps.md');
    fs.writeFileSync(outPath, `${lines.join('\n')}\n`, 'utf8');
    return outPath;
  }

  private resolveReportDir(): string {
    for (let dir = __dirname; ; dir = path.dirname(dir)) {
      const candidate = path.join(dir, 'tmp', 'reports', 'heat-treatment');
      const marker = path.join(dir, 'shared', 'processed', 'heat-treatment', 'index.json');
      if (fs.existsSync(marker)) return candidate;
      if (path.dirname(dir) === dir) {
        throw new Error(`project root not found above ${__dirname}`);
      }
    }
  }
}
