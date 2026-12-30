import * as fs from 'fs';
import * as path from 'path';
import { HeatTreatmentDataset } from '../../../src/modules/heat-treatment/utils/heat-treatment-dataset';
import { HeatTreatmentDatasetKind } from '../../../src/modules/heat-treatment/enums/heat-treatment-dataset-kind.enum';
import { CoolingCurveFilmCollapse } from '../../../src/modules/thermodynamics/utils/cooling-curve-film-collapse';

function load(relative: string): Record<string, unknown> {
  for (let dir = __dirname; ; dir = path.dirname(dir)) {
    const file = path.join(dir, 'shared', 'processed', relative);
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
    if (path.dirname(dir) === dir) throw new Error(`dataset not found: ${relative}`);
  }
}

describe('Leidenfrost printed datasets', () => {
  it('stores the Pronko nitrogen temperatures', () => {
    const doc = load('heat-transfer/pronko1978/printed.json') as {
      tables: Array<{ points: Array<{ material: string; temperatureK: number }> }>;
    };
    const points = doc.tables[0].points;
    expect(points.find((row) => row.material === 'Copper')?.temperatureK).toBe(110);
    expect(points.find((row) => row.material === 'Stainless steel')?.temperatureK).toBe(115);
    expect(points.find((row) => row.material === 'FP-734 fluoroplastic')?.temperatureK).toBe(180);
  });

  it('stores the eight Mikheev limiting superheats and no water row', () => {
    const doc = load('heat-transfer/mikheev1977/printed.json') as {
      tables: Array<{ points: Array<{ liquid: string; limitingC: number }> }>;
    };
    expect(doc.tables[0].points).toHaveLength(8);
    expect(doc.tables[0].points.some((row) => row.liquid === 'water')).toBe(false);
    expect(doc.tables[0].points.find((row) => row.liquid === 'ethanol')?.limitingC).toBe(195);
  });

  it('stores one Brito film-collapse row per cooling curve', () => {
    const doc = load('heat-treatment/quenchant-model-parameters/brito_film_collapse.json') as {
      rows: Array<{ curveId: string; noFilmStage: number; temperature_K?: number }>;
    };
    expect(doc.rows).toHaveLength(24);
    expect(doc.rows.some((row) => row.noFilmStage === 1)).toBe(true);
    expect(doc.rows.some((row) => row.temperature_K !== undefined)).toBe(true);
    HeatTreatmentDataset.resetCache();
    for (const row of doc.rows) {
      const read = CoolingCurveFilmCollapse.read(row.curveId);
      expect(read?.noFilmStage).toBe(row.noFilmStage === 1);
      if (row.temperature_K !== undefined) expect(read?.temperature_K).toBe(row.temperature_K);
    }
    expect(HeatTreatmentDataset.listEntryIds(HeatTreatmentDatasetKind.QuenchCoolingCurve)).toHaveLength(24);
  });

  it('stores the Dhir and Purohit minimum film-boiling tables', () => {
    type Range = { min: number; max: number };
    type Row = {
      subcooling_K?: number; velocity_m_s?: number; deltaTMin_K: Range; hMin_W_m2K: Range; qMin_W_m2: Range;
    };
    const doc = load('heat-transfer/dhirPurohit1978/printed.json') as {
      tables: Array<{ series: Array<{ surface?: string; subcooling_K?: number; points: Row[] }> }>;
    };
    const [natural, forced] = doc.tables.map((table) => table.series.flatMap((series) => series.points));
    expect(natural).toHaveLength(17);
    expect(forced).toHaveLength(24);
    const steel50 = doc.tables[0].series[0].points.find((row) => row.subcooling_K === 50);
    expect(steel50?.deltaTMin_K).toEqual({ min: 553, max: 553 });
    expect(steel50?.qMin_W_m2).toEqual({ min: 292000, max: 307000 });
    const middle = (range: Range) => (range.min + range.max) / 2;
    for (const row of [...natural, ...forced]) {
      const ratio = (middle(row.hMin_W_m2K) * middle(row.deltaTMin_K)) / middle(row.qMin_W_m2);
      expect(Math.abs(ratio - 1)).toBeLessThan(0.06);
    }
  });

  it('stores Kutateladze inception pressures in pascals', () => {
    const doc = load('heat-transfer/kutateladze1979-inception/printed.json') as {
      tables: Array<{ points: Array<{ liquid: string; pressureMin_Pa: number; pressureMax_Pa: number }> }>;
    };
    const benzene = doc.tables[0].points.find((row) => row.liquid === 'benzene');
    expect(benzene?.pressureMin_Pa).toBe(1.0e-6);
    expect(benzene?.pressureMax_Pa).toBe(5.0e-6);
  });

  it('stores salt CHF separately from the digitised density rows', () => {
    const doc = load('heat-treatment/quenchant-model-parameters/q_cr1_printed_mass_percent.json') as {
      rows: Array<{ solute: string; qCr1: number }>;
    };
    expect(doc.rows.find((row) => row.solute === 'NaCl')?.qCr1).toBe(12000000);
    expect(doc.rows.find((row) => row.solute === 'NaOH')?.qCr1).toBe(16500000);
  });
});
