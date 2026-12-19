import { HeatTreatmentCatalogService } from '../../../../src/modules/heat-treatment/services/heat-treatment-catalog.service';
import { HeatTreatmentDataset } from '../../../../src/modules/heat-treatment/utils/heat-treatment-dataset';
import { HeatTreatmentDatasetKind } from '../../../../src/modules/heat-treatment/enums/heat-treatment-dataset-kind.enum';

describe('HeatTreatmentCatalogService', () => {
  let service: HeatTreatmentCatalogService;

  beforeEach(() => {
    HeatTreatmentDataset.resetCache();
    service = new HeatTreatmentCatalogService();
  });

  afterEach(() => {
    HeatTreatmentDataset.resetCache();
  });

  it('lists promoted OCR-derived entries', () => {
    const summary = service.listAll();
    expect(summary.total).toBeGreaterThan(0);
    expect(
      summary.entries.some((e) => e.kind === HeatTreatmentDatasetKind.WaterSaltSolution),
    ).toBe(true);
  });

  it('lists no cooling-curve entries until digitised', () => {
    expect(service.listByKind(HeatTreatmentDatasetKind.QuenchCoolingCurve)).toEqual([]);
    expect(service.listByKind(HeatTreatmentDatasetKind.CctDiagram)).toEqual([]);
  });

  it('loads a validated A2 NaCl salt-grouped file', () => {
    const record = service.getValidatedRecord(
      HeatTreatmentDatasetKind.WaterSaltSolution,
      'a2-nacl',
    ) as {
      quenchant: string;
      rows: Array<{ concentration: number; density?: number }>;
    };
    expect(record).toBeDefined();
    expect(record.quenchant).toBe('NaCl');
    const row = record.rows.find((r) => r.concentration === 0.2);
    expect(row?.density).toBe(1147.8);
  });

  it('returns undefined for a missing record id', () => {
    expect(
      service.getValidatedRecord(HeatTreatmentDatasetKind.QuenchCoolingCurve, 'missing'),
    ).toBeUndefined();
  });
});
