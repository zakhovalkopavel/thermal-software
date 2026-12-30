import { BoilingCurveInputDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/boiling-curve-input.dto';
import { BoilingCurveRegime } from '../../../../src/modules/thermodynamics/enums/boiling-curve-regime.enum';
import { boilingCurve } from '../boiling-curve.factory';

const COPPER: BoilingCurveInputDto = {
  compoundId: 'water', T_fluid_K: 373.15, P_Pa: 101325, wallCompoundId: 'copper',
};
const COLD_STEEL: BoilingCurveInputDto = { ...COPPER, T_fluid_K: 293.15, wallCompoundId: 'aisi_304' };

describe('BoilingConvectionService', () => {
  const curve = boilingCurve();

  it('starts the curve at the bath and convects up to the start of boiling', () => {
    const { points, onset, T_bath_K, T_sat_K } = curve.evaluate(COLD_STEEL);
    expect(points[0].T_wall_K).toBeLessThan(T_bath_K! + 5);
    expect(points[0].T_wall_K).toBeGreaterThan(T_bath_K!);
    expect(points.filter((point) => point.T_wall_K < T_sat_K!).length).toBeGreaterThan(20);
    for (const point of points.filter((item) => item.T_wall_K < onset!.T_wall_K - 1e-6)) {
      expect(point.regime).toBe(BoilingCurveRegime.Convection);
    }
    const after = points.find((point) => point.T_wall_K > onset!.T_wall_K + 1e-6);
    expect(after!.regime).toBe(BoilingCurveRegime.Nucleate);
  });

  it('has no jump at the start of boiling', () => {
    for (const input of [COPPER, COLD_STEEL]) {
      const { points, onset } = curve.evaluate(input);
      expect(onset!.deltaT_K).toBeGreaterThan(0);
      const index = points.findIndex((point) => Math.abs(point.T_wall_K - onset!.T_wall_K) < 1e-6);
      expect(points[index + 1].q_W_m2 / points[index].q_W_m2).toBeLessThan(1.5);
      expect(points[index].q_W_m2).toBeCloseTo(onset!.q_W_m2, 3);
    }
  });

  it('is within a factor of two of the quenched plates of PriceFletcher1980 below boiling', () => {
    const { points, T_sat_K } = curve.evaluate(COLD_STEEL);
    const point = points.reduce((best, item) => (
      Math.abs(item.T_wall_K - (T_sat_K! - 7)) < Math.abs(best.T_wall_K - (T_sat_K! - 7)) ? item : best
    ));
    // Fig. 10a, plate 1: 163.8 kW/m2 at 7.15 K below boiling in 20 degC water.
    expect(point.q_W_m2 / 163767).toBeGreaterThan(0.5);
    expect(point.q_W_m2 / 163767).toBeLessThan(2);
  });

  it('uses the cylinder formula when a diameter is given', () => {
    const plate = curve.evaluate(COLD_STEEL).points[10];
    const wire = curve.evaluate({ ...COLD_STEEL, diameter_m: 0.002 }).points[10];
    expect(wire.regime).toBe(BoilingCurveRegime.Convection);
    expect(wire.h_W_m2K).toBeGreaterThan(plate.h_W_m2K);
  });
});
