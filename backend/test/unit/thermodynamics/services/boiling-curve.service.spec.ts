import { BoilingCurveInputDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/boiling-curve-input.dto';
import { BoilingCurveRegime } from '../../../../src/modules/thermodynamics/enums/boiling-curve-regime.enum';
import { LeidenfrostLiquidKind } from '../../../../src/modules/thermodynamics/enums/leidenfrost-liquid-kind.enum';
import { boilingCurve } from '../boiling-curve.factory';

const WATER_COPPER: BoilingCurveInputDto = {
  compoundId: 'water', T_fluid_K: 373.15, P_Pa: 101325, wallCompoundId: 'copper',
};
const WATER_STEEL: BoilingCurveInputDto = { ...WATER_COPPER, T_fluid_K: 293.15, wallCompoundId: 'aisi_304' };

describe('BoilingCurveService', () => {
  const curve = boilingCurve();

  it('reproduces the approach table for boiling water on copper', () => {
    const { peak, minimum } = curve.evaluate(WATER_COPPER);
    expect(peak!.q_W_m2 / 1e6).toBeCloseTo(0.84, 1);
    expect(peak!.fluxMethod).toBe('kalinin-1987-flux');
    expect(peak!.deltaT_K).toBeCloseTo(20.3, 0);
    expect(minimum!.q_W_m2 / 1e3).toBeCloseTo(18, 0);
    expect(minimum!.deltaT_K).toBeCloseTo(67, 0);
  });

  it('keeps Lienhard–Dhir on AISI 316 in boiling water and on copper in a cold bath', () => {
    const steel = curve.evaluate({ ...WATER_COPPER, wallCompoundId: 'aisi_316' });
    expect(steel.peak!.q_W_m2 / 1e6).toBeCloseTo(1.26, 1);
    expect(steel.peak!.fluxMethod).toBe('lienhard-dhir');
    const cold = curve.evaluate({ ...WATER_COPPER, T_fluid_K: 293.15 });
    expect(cold.peak!.fluxMethod).toBe('lienhard-dhir');
  });

  it('keeps q1 and raises ΔT1 for AISI 304 in 20 °C water', () => {
    const { peak, minimum } = curve.evaluate(WATER_STEEL);
    expect(peak!.q_W_m2 / 6.09e6).toBeCloseTo(1, 1);
    expect(peak!.deltaT_K).toBeGreaterThan(250);
    expect(Math.abs(minimum!.deltaT_K / 673 - 1)).toBeLessThan(0.1);
  });

  it('keeps the clean-steel angle when the caller supplies one', () => {
    const assumed = curve.evaluate(WATER_STEEL).peak!.deltaT_K;
    const supplied = curve.evaluate({ ...WATER_STEEL, contactAngle_deg: 54 }).peak!.deltaT_K;
    expect(supplied).toBeLessThan(assumed);
    expect(Math.abs(supplied / 225 - 1)).toBeLessThan(0.1);
  });

  it('has its highest flux at the peak and falls to the minimum before film boiling', () => {
    const result = curve.evaluate(WATER_STEEL);
    const highest = Math.max(...result.points.map((point) => point.q_W_m2));
    expect(highest).toBeCloseTo(result.peak!.q_W_m2, 0);
    const transition = result.points.filter((point) => point.regime === BoilingCurveRegime.Transition);
    transition.slice(1).forEach((point, index) => {
      expect(point.q_W_m2).toBeLessThanOrEqual(transition[index].q_W_m2);
    });
    const film = result.points.filter((point) => point.regime === BoilingCurveRegime.Film);
    film.slice(1).forEach((point, index) => {
      expect(point.q_W_m2).toBeGreaterThan(film[index].q_W_m2);
    });
    expect(film[0].q_W_m2).toBeGreaterThanOrEqual(result.minimum!.q_W_m2);
  });

  it('divides the flux by wall minus bath', () => {
    const result = curve.evaluate(WATER_STEEL);
    const point = result.points[50];
    expect(point.h_W_m2K).toBeCloseTo(point.q_W_m2 / (point.T_wall_K - result.T_bath_K!), 6);
  });

  it('uses a measured peak superheat from the caller', () => {
    const result = curve.evaluate({ ...WATER_COPPER, peakSuperheat_K: 30, wallRough: true });
    expect(result.peak!.deltaT_K).toBe(30);
    expect(result.peak!.method).toBe('caller');
    expect(result.peak!.fluxMethod).toBe('kalinin-1987-flux');
  });

  it('uses a caller surface-fluid factor for another liquid', () => {
    const result = curve.evaluate({
      ...WATER_COPPER, compoundId: 'acetone', T_fluid_K: 329.2, rohsenowCsf: 0.006,
    });
    expect(result.peak!.method).toBe('rohsenow-crossing');
  });

  it('forms curves for the measured organic liquids and nitrogen', () => {
    const cases: [string, number][] = [
      ['acetone', 329.2], ['Pentane', 309.2], ['benzene', 353.2],
      ['1,1,2-trichlorotrifluoroethane', 320.7], ['nitrogen', 77.35],
    ];
    for (const [compoundId, T_fluid_K] of cases) {
      const result = curve.evaluate({ ...WATER_COPPER, compoundId, T_fluid_K });
      expect(result.reason).toBeUndefined();
      expect(result.minimum!.T_wall_K).toBeGreaterThan(result.peak!.T_wall_K);
    }
  });

  it('warns for an assumed contact angle, a rough wall and an unfitted wall', () => {
    const result = curve.evaluate({
      ...WATER_COPPER, compoundId: 'ethanol', T_fluid_K: 351.4, wallCompoundId: 'nickel', wallRough: true,
    });
    expect(result.warnings.join(' ')).toMatch(/42° is assumed/);
    expect(result.warnings.join(' ')).toMatch(/Rough walls/);
    expect(result.warnings.join(' ')).toMatch(/copper shape/);
  });

  it('forms curves for every steel offered as a wall', () => {
    for (const wallCompoundId of ['mild_steel', 'aisi_316', 'sae-1018', 'sae-1078']) {
      const result = curve.evaluate({ ...WATER_STEEL, wallCompoundId });
      expect(result.reason).toBeUndefined();
      expect(result.minimum!.T_wall_K).toBeGreaterThan(result.peak!.T_wall_K);
    }
  });

  it('takes the bath from its subcooling', () => {
    const { T_fluid_K: _, ...rest } = WATER_COPPER;
    const result = curve.evaluate({ ...rest, bathSubcooling_K: 30 });
    expect(result.T_sat_K! - result.T_bath_K!).toBeCloseTo(30, 6);
  });

  it('gives a reason and no points for oil, salt and crossed points', () => {
    for (const liquidKind of [LeidenfrostLiquidKind.Oil, LeidenfrostLiquidKind.Salt]) {
      const refused = curve.evaluate({ ...WATER_STEEL, liquidKind });
      expect(refused.points).toHaveLength(0);
      expect(refused.reason).toBeDefined();
    }
    expect(curve.evaluate({ ...WATER_COPPER, peakSuperheat_K: 500 }).reason).toMatch(/not hotter/);
  });

  it('evaluates one wall temperature and refuses a wall at saturation', () => {
    expect(curve.at(WATER_STEEL, 700)!.minimumFluxMethod).toBe('dhir-purohit');
    expect(curve.at(WATER_STEEL, 700)!.point!.regime).toBe(BoilingCurveRegime.Transition);
    expect(curve.at(WATER_STEEL, 373)!.point).toBeUndefined();
    expect(curve.at({ ...WATER_STEEL, liquidKind: LeidenfrostLiquidKind.Oil }, 700)).toBeUndefined();
  });

  it('limits the sampled curve to the requested wall temperature and count', () => {
    const result = curve.evaluate({ ...WATER_STEEL, T_wall_max_K: 500, pointCount: 20 });
    expect(result.points.length).toBeLessThanOrEqual(22);
    expect(Math.max(...result.points.map((point) => point.T_wall_K))).toBeCloseTo(500, 6);
  });
});
