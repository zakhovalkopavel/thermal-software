import { RefKey } from '../../../../src/common/thermal/enum/ref-key.enum';
import { HeatTreatmentDatasetKind } from '../../../../src/modules/heat-treatment/enums/heat-treatment-dataset-kind.enum';
import { HeatTreatmentCatalogService } from '../../../../src/modules/heat-treatment/services/heat-treatment-catalog.service';
import { SolutionConductivityModel } from '../../../../src/modules/heat-treatment/types/solution-conductivity-model.type';
import { HeatTreatmentDataset } from '../../../../src/modules/heat-treatment/utils/heat-treatment-dataset';
import { HeatTreatmentFormatValidator } from '../../../../src/modules/heat-treatment/utils/heat-treatment-format-validator';

describe('solution-conductivity-model datasets', () => {
  const kind = HeatTreatmentDatasetKind.SolutionConductivityModel;

  beforeEach(() => {
    HeatTreatmentDataset.resetCache();
  });

  function load(id: string): SolutionConductivityModel {
    const record = new HeatTreatmentCatalogService().getValidatedRecord(kind, id);
    return record as SolutionConductivityModel;
  }

  it('loads the six files and rejects a coefficient file that also stores measurements', () => {
    expect(new HeatTreatmentCatalogService().listByKind(kind)).toHaveLength(6);
    const wang = load('wang2012');
    const salts = load('magomedov1998-coefficients');
    const measured = load('magomedov1998-measurements');
    const mohamad = load('mohamad2022');
    expect(wang.basis.ref).toBe(RefKey.WangAnderko2012);
    expect(salts.basis.ref).toBe(RefKey.Magomedov1998);
    expect(measured.basis.ref).toBe(RefKey.Magomedov1998);
    expect(mohamad.basis.ref).toBe(RefKey.MohamadJawad2022);
    expect(wang).not.toHaveProperty('measurements');
    expect(measured).not.toHaveProperty('salts');
    const mixed = HeatTreatmentFormatValidator.validate(kind, {
      ...salts,
      measurements: [{ temperatureK: 293.15 }],
    });
    expect(mixed.ok).toBe(false);
    expect(mixed.issues.some((issue) => issue.path === 'measurements')).toBe(true);
  });

  it('keeps Wang blanks omitted and the printed Table 4 and 5 defects', () => {
    const wang = load('wang2012');
    const sodium = wang.ions?.find((ion) => ion.species === 'Na+');
    expect(sodium?.alpha1).toBe(0);
    expect(wang.conductivityPairs).toHaveLength(14);
    const bicarbonate = wang.conductivityPairs?.find((pair) => pair.i === 'Na+' && pair.j === 'HCO3-');
    expect(bicarbonate?.beta20).toBe(-77.1356);
    expect(bicarbonate?.printedCharge).toBe('2-');
    expect(bicarbonate).not.toHaveProperty('beta10');
    const magnesiumChloride = wang.conductivityPairs?.find((pair) => pair.i === 'Mg2+' && pair.j === 'Cl-');
    expect(magnesiumChloride?.beta2P).toBe(0.00799346);
    expect(magnesiumChloride).not.toHaveProperty('beta1P');
    const speciation = wang.speciation as {
      closed: boolean;
      interactions: Array<{ i: string; j: string; b2: number; c2: number }>;
    };
    expect(speciation.closed).toBe(false);
    expect(speciation.interactions).toHaveLength(36);
    const sulfate = speciation.interactions.find((row) => row.i === 'Na+' && row.j === 'SO42-');
    expect(sulfate?.c2).toBe(2.4044);
    const pair = speciation.interactions.find((row) => row.i === 'CaCl2(aq)' && row.j === 'Na+');
    expect(pair?.b2).toBe(17433);
  });

  it('stores Magomedov coefficients and only the experimental columns', () => {
    const salts = load('magomedov1998-coefficients');
    expect(salts.salts).toHaveLength(29);
    const sodiumChloride = salts.salts?.find((row) => row.formula === 'NaCl');
    expect(sodiumChloride?.a).toBeCloseTo(1.65e-3, 8);
    expect(sodiumChloride).not.toHaveProperty('aTimes1e7');
    const sodiumFluoride = salts.salts?.find((row) => row.formula === 'NaF');
    expect(sodiumFluoride?.a).toBeCloseTo(-9e-4, 8);
    expect(sodiumFluoride?.solubilityBelow20WtPercent).toBe(true);
    const measured = load('magomedov1998-measurements');
    expect(measured.sources?.map((source) => source.id)).toEqual(['13', '15', '16']);
    expect(measured.tables?.map((table) => table.pages)).toEqual(['49', '50', '50', '51']);
    expect(measured.tables?.map((table) => table.source)).toEqual(['15', '13', '16', '15']);
    const states = (measured.tables ?? []).reduce((sum, table) => {
      const mixtures = table.mixtures as Array<{ points: Array<{ thermalConductivity: number | number[] }> }>;
      return sum + mixtures.reduce((inner, mixture) => (
        inner + mixture.points.reduce((count, point) => (
          count + (Array.isArray(point.thermalConductivity) ? point.thermalConductivity.length : 1)
        ), 0)
      ), 0);
    }, 0);
    expect(states).toBe(212);
    const table2 = measured.tables?.find((table) => table.id === '2');
    const chloride = (table2?.mixtures as Array<{
      components: Array<{ massPercent: number }>;
      points: Array<{ temperatureK: number; thermalConductivity: number[] }>;
    }>).find((mixture) => mixture.components[0].massPercent === 10);
    const chloridePoint = chloride?.points.find((point) => point.temperatureK === 293.15);
    expect(chloridePoint?.thermalConductivity[0]).toBeCloseTo(5.81e-1, 5);
    const table4 = measured.tables?.find((table) => table.id === '4');
    const potassium = (table4?.mixtures as Array<{
      components: Array<{ formula: string; massPercent: number }>;
      points: Array<{ temperatureK: number; thermalConductivity: number }>;
    }>).find((mixture) => mixture.components.some((part) => part.formula === 'KCl') && mixture.components[0].massPercent === 10);
    const potassiumPoint = potassium?.points.find((point) => point.temperatureK === 373.15);
    expect(potassiumPoint?.thermalConductivity).toBeCloseTo(6.5e-1, 5);
    expect(measured.confidence).toBe('measured');
  });

  it('stores Mohamad coefficients without the calculated grids', () => {
    const mohamad = load('mohamad2022');
    expect(mohamad.ions).toHaveLength(33);
    expect(mohamad.systems).toHaveLength(74);
    const carbonate = mohamad.ions?.find((ion) => ion.species === 'CO32-');
    expect(carbonate?.a).toBe(-0.0065);
    const sodiumChloride = mohamad.systems?.find((row) => row.formula === 'NaCl');
    expect(sodiumChloride?.a).toBeCloseTo(1.68e-3, 8);
    expect(sodiumChloride).not.toHaveProperty('aTimes1e5');
    const checkpoints = load('mohamad-jawad-2022-checkpoints');
    expect(checkpoints.content).toBe('checkpoints');
    const table = checkpoints.tables?.find((row) => row.id === '4');
    expect(table?.pages).toBe('859');
    expect(table?.equation).toBe('5');
    const first = (table?.mixtures as Array<{
      points: Array<{ temperatureK: number; thermalConductivity: number[] }>;
    }>)[0].points.find((point) => point.temperatureK === 293.15);
    expect(first?.thermalConductivity[0]).toBeCloseTo(5.93e-1, 5);
    const magomedovChecks = load('magomedov1998-checkpoints');
    const mixtures = magomedovChecks.tables?.[0].mixtures as Array<{ points: unknown[] }>;
    expect(mixtures).toHaveLength(5);
    expect(mixtures.reduce((sum, mixture) => sum + mixture.points.length, 0)).toBe(10);
    expect(mohamad).not.toHaveProperty('measurements');
    expect(mohamad.notes?.some((note) => note.includes('10 r c / m'))).toBe(true);
  });
});
