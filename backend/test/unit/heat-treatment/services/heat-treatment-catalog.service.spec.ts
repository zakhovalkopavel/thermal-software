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

  it('lists Brito vegetable-oil cooling curves', () => {
    const entries = service.listByKind(HeatTreatmentDatasetKind.QuenchCoolingCurve);
    expect(entries).toHaveLength(24);
    const record = service.getValidatedRecord(
      HeatTreatmentDatasetKind.QuenchCoolingCurve,
      'brito-sunflower-oil-1045-25c',
    ) as {
      quenchant: string;
      bathTemperature: number;
      initialTemperature: number;
      agitation: string;
      confidence: string;
      ref: string;
      probe: { material: string; diameter: number; length: number };
      series: Array<{ t: number; T: number }>;
    };
    expect(record.quenchant).toBe('sunflower-oil');
    expect(record.bathTemperature).toBe(298.15);
    expect(record.initialTemperature).toBe(1123.15);
    expect(record.agitation).toBe('none');
    expect(record.confidence).toBe('measured');
    expect(record.ref).toBe('BritoRamosResende2018');
    expect(record.probe).toEqual({
      material: 'AISI 1045',
      diameter: 0.013,
      length: 0.06,
    });
    expect(record.series[0]).toEqual({ t: 1, T: 1120.15 });
  });

  it('lists no CCT entries until digitised', () => {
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

  it('validates the stored Leidenfrost oil and salt parameter files', () => {
    const ids = [
      'brito_film_collapse',
      'q_cr1_printed_mass_percent',
      'kobasko_2010_oil_cooling',
      'kobasko_2010_oil_viscosity',
      'simencio_2016_oil_cooling',
      'simencio_2016_oil_viscosity',
      'simencio_otero_2018_oil_cooling',
      'simencio_otero_2018_oil_viscosity',
      'simencio_otero_2018_oil_peak_flux',
    ];
    for (const id of ids) {
      expect(service.getValidatedRecord(HeatTreatmentDatasetKind.QuenchantModelParameter, id)).toBeDefined();
    }
    const collapse = service.getValidatedRecord(
      HeatTreatmentDatasetKind.QuenchantModelParameter,
      'brito_film_collapse',
    ) as { rows: unknown[]; basis: { ref: string } };
    expect(collapse.rows).toHaveLength(24);
    expect(collapse.basis.ref).toBe('BritoRamosResende2018');
  });

  it('returns undefined for a missing record id', () => {
    expect(
      service.getValidatedRecord(HeatTreatmentDatasetKind.QuenchCoolingCurve, 'missing'),
    ).toBeUndefined();
  });
});
