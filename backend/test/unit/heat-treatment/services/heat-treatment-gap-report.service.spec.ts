import * as fs from 'fs';
import { HeatTreatmentCatalogService } from '../../../../src/modules/heat-treatment/services/heat-treatment-catalog.service';
import { HeatTreatmentGapReportService } from '../../../../src/modules/heat-treatment/services/heat-treatment-gap-report.service';
import { HeatTreatmentDataset } from '../../../../src/modules/heat-treatment/utils/heat-treatment-dataset';

describe('HeatTreatmentGapReportService', () => {
  let service: HeatTreatmentGapReportService;

  beforeEach(() => {
    HeatTreatmentDataset.resetCache();
    service = new HeatTreatmentGapReportService(new HeatTreatmentCatalogService());
  });

  afterEach(() => {
    HeatTreatmentDataset.resetCache();
  });

  it('lists seeded gaps G1–G10', () => {
    const gaps = service.listGaps();
    expect(gaps).toHaveLength(10);
    expect(gaps.map((g) => g.id)).toEqual([
      'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'G9', 'G10',
    ]);
    expect(gaps.find((g) => g.id === 'G1')?.status).toBe('closed');
    expect(gaps.find((g) => g.id === 'G6')?.status).toBe('closed');
    expect(gaps.find((g) => g.id === 'G7')?.status).toBe('closed');
    expect(
      gaps
        .filter((g) => g.id !== 'G1' && g.id !== 'G6' && g.id !== 'G7')
        .every((g) => g.status === 'open'),
    ).toBe(true);
  });

  it('writes a markdown report under tmp/reports/heat-treatment', () => {
    const outPath = service.writeReport();
    expect(outPath).toContain('tmp/reports/heat-treatment/gaps.md');
    expect(fs.existsSync(outPath)).toBe(true);
    const body = fs.readFileSync(outPath, 'utf8');
    expect(body).toContain('G1');
    expect(body).toMatch(/Promoted dataset records: \*\*\d+\*\*/);
    expect(body).not.toContain('Promoted dataset records: **0**');
  });
});
