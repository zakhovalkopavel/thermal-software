import { RefKey } from '../../../../src/common/thermal/enum/ref-key.enum';
import { HeatTreatmentDatasetKind } from '../../../../src/modules/heat-treatment/enums/heat-treatment-dataset-kind.enum';
import { HeatTreatmentCatalogService } from '../../../../src/modules/heat-treatment/services/heat-treatment-catalog.service';
import { SolutionConductivityModel } from '../../../../src/modules/heat-treatment/types/solution-conductivity-model.type';
import { SolutionSurfaceTensionModel } from '../../../../src/modules/heat-treatment/types/solution-surface-tension-model.type';
import { AuthorCheckpoint } from '../../../../src/modules/heat-treatment/utils/author-checkpoint';
import { HeatTreatmentDataset } from '../../../../src/modules/heat-treatment/utils/heat-treatment-dataset';
import { MagomedovConductivity } from '../../../../src/modules/heat-treatment/utils/magomedov-conductivity';
import {
  LILU_INPUT_NOT_PRINTED_EQUATIONS,
  LILU_NO_PRINTED_RESULT_SALTS,
  MAGOMEDOV_CHECKED_EQUATIONS,
  MAGOMEDOV_CHECKED_SALTS,
  MAGOMEDOV_INPUT_NOT_PRINTED_EQUATIONS,
  MAGOMEDOV_INPUT_NOT_PRINTED_SALTS,
  MAGOMEDOV_NO_PRINTED_RESULT_SALTS,
  MOHAMAD_INPUT_NOT_PRINTED,
  PRINTED_LAMBDA_TIMES_1E3_HALF_UNIT,
  WANG_NO_PRINTED_RESULT,
} from '../data/author-checkpoint-register.data';

type PolynomialConstants = {
  cubicFactor: number;
  pressureTerm: number;
  waterT3: number;
  waterT2: number;
  waterT: number;
  waterConstant: number;
  waterPressureTemperature: number;
};

describe('author checkpoints for solution conductivity', () => {
  const kind = HeatTreatmentDatasetKind.SolutionConductivityModel;

  beforeEach(() => {
    HeatTreatmentDataset.resetCache();
  });

  function load(id: string): SolutionConductivityModel {
    return new HeatTreatmentCatalogService().getValidatedRecord(kind, id) as SolutionConductivityModel;
  }

  it('reproduces or records each printed Magomedov formula (2) cell', () => {
    const record = load('magomedov1998-coefficients');
    expect(record.basis.ref).toBe(RefKey.Magomedov1998);
    const constants = record.constants as PolynomialConstants;
    const salts = new Map(
      (record.salts ?? []).map((salt) => [String(salt.formula), Number(salt.a)]),
    );
    const mixtures = (load('magomedov1998-checkpoints').tables?.[0].mixtures ?? []) as Array<{
      components: Array<{ formula: string; massPercent: number }>;
      points: Array<{
        temperatureK: number;
        pressureMPa: number;
        thermalConductivity: number;
        deltaTimes1e3: number;
      }>;
    }>;
    let pointCount = 0;
    for (const mixture of mixtures) {
      expect(mixture.points.length).toBeGreaterThanOrEqual(2);
      const components = mixture.components.map((component) => ({
        a: salts.get(component.formula) ?? Number.NaN,
        massPercent: component.massPercent,
      }));
      for (const point of mixture.points) {
        pointCount += 1;
        const printedTimes1e3 = point.thermalConductivity * 1e3;
        const times1e3 = MagomedovConductivity.waterPolynomial(
          point.temperatureK,
          point.pressureMPa,
          components,
          constants,
        ) * 1e3;
        const delta = times1e3 - printedTimes1e3;
        expect(delta).toBeCloseTo(point.deltaTimes1e3, 2);
        expect(AuthorCheckpoint.matchesRounding(
          times1e3,
          printedTimes1e3,
          PRINTED_LAMBDA_TIMES_1E3_HALF_UNIT,
        )).toBe(Math.abs(point.deltaTimes1e3) <= PRINTED_LAMBDA_TIMES_1E3_HALF_UNIT);
      }
    }
    expect(mixtures).toHaveLength(5);
    expect(pointCount).toBe(10);
  });

  it('registers every Magomedov salt and equation once', () => {
    const record = load('magomedov1998-coefficients');
    const formulas = (record.salts ?? []).map((salt) => String(salt.formula)).sort();
    const registered = [
      ...MAGOMEDOV_CHECKED_SALTS,
      ...MAGOMEDOV_INPUT_NOT_PRINTED_SALTS,
      ...MAGOMEDOV_NO_PRINTED_RESULT_SALTS,
    ].sort();
    expect(registered).toEqual(formulas);
    expect(new Set(registered).size).toBe(registered.length);
    const equations = (record.equations ?? []).map((equation) => equation.id).sort();
    expect([...MAGOMEDOV_CHECKED_EQUATIONS, ...MAGOMEDOV_INPUT_NOT_PRINTED_EQUATIONS].sort())
      .toEqual(equations);
    const mixtures = (load('magomedov1998-checkpoints').tables?.[0].mixtures ?? []) as Array<{
      components: Array<{ formula: string }>;
      points: unknown[];
    }>;
    for (const formula of MAGOMEDOV_CHECKED_SALTS) {
      const points = mixtures.filter((mixture) => mixture.components.some((part) => part.formula === formula));
      expect(points.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('registers every Wang group as having no printed result', () => {
    const record = load('wang2012');
    const groups = [
      ...(record.equations ?? []).map((equation) => `equation:${equation.id}`),
      ...(record.ions ?? []).map((ion) => `ion:${String(ion.species)}`),
      ...(record.conductivityPairs ?? []).map((pair) => `pair:${String(pair.i)}|${String(pair.j)}`),
      ...(((record.speciation?.standardStates ?? []) as Array<Record<string, unknown>>))
        .map((state) => `state:${String(state.species)}`),
      ...(((record.speciation?.interactions ?? []) as Array<Record<string, unknown>>))
        .map((row) => `interaction:${String(row.i)}|${String(row.j)}`),
    ].sort();
    expect([...WANG_NO_PRINTED_RESULT].sort()).toEqual(groups);
  });

  it('registers every Mohamad group as waiting on an unprinted input', () => {
    const record = load('mohamad2022');
    const groups = [
      ...(record.equations ?? []).map((equation) => `equation:${equation.id}`),
      ...(record.ions ?? []).map((ion) => `ion:${String(ion.species)}`),
      ...(record.systems ?? []).map((system) => `system:${String(system.formula)}`),
    ].sort();
    expect([...MOHAMAD_INPUT_NOT_PRINTED].sort()).toEqual(groups);
  });

  it('registers every Li–Lu salt and equation once', () => {
    const kind = HeatTreatmentDatasetKind.SolutionSurfaceTensionModel;
    const record = new HeatTreatmentCatalogService()
      .getValidatedRecord(kind, 'li-lu-2001-coefficients') as SolutionSurfaceTensionModel;
    expect(record.basis.ref).toBe(RefKey.LiLu2001);
    const formulas = (record.salts ?? []).map((salt) => String(salt.formula)).sort();
    expect([...LILU_NO_PRINTED_RESULT_SALTS].sort()).toEqual(formulas);
    expect(new Set(LILU_NO_PRINTED_RESULT_SALTS).size).toBe(LILU_NO_PRINTED_RESULT_SALTS.length);
    const equations = (record.equations ?? []).map((equation) => equation.id).sort();
    expect([...LILU_INPUT_NOT_PRINTED_EQUATIONS].sort()).toEqual(equations);
  });
});
