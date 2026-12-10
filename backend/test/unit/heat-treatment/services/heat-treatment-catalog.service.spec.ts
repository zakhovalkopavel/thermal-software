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

  it('returns an empty catalog until data is wired', () => {
    const summary = service.listAll();
    expect(summary.total).toBe(0);
    expect(summary.entries).toEqual([]);
  });

  it('lists no entries for each record kind', () => {
    expect(service.listByKind(HeatTreatmentDatasetKind.QuenchCoolingCurve)).toEqual([]);
    expect(service.listByKind(HeatTreatmentDatasetKind.CctDiagram)).toEqual([]);
  });

  it('returns undefined for a missing record id', () => {
    expect(
      service.getValidatedRecord(HeatTreatmentDatasetKind.QuenchCoolingCurve, 'missing'),
    ).toBeUndefined();
  });
});
