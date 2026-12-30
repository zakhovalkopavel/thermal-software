import { BOILING_CURVE } from '../../../../src/modules/thermodynamics/constants/boiling-curve.constants';
import { BoilingCurveShape } from '../../../../src/modules/thermodynamics/utils/boiling-curve-shape';

const POINTS = {
  peakFlux_W_m2: 1e6, peakSuperheat_K: 100, minimumFlux_W_m2: 5e4, minimumSuperheat_K: 400,
};

describe('BoilingCurveShape', () => {
  for (const shape of [BOILING_CURVE.steelShape, BOILING_CURVE.steelColdShape, BOILING_CURVE.copperShape]) {
    const at = (deltaT_K: number) => BoilingCurveShape.flux({ ...POINTS, deltaT_K, shape });

    it(`meets both points with zero slope for p = ${shape.p}`, () => {
      expect(at(100)).toBeCloseTo(1e6, 3);
      expect(at(400)).toBeCloseTo(5e4, 3);
      expect(Math.abs(at(100.01) / at(100) - 1)).toBeLessThan(1e-6);
      expect(Math.abs(at(99.99) / at(100) - 1)).toBeLessThan(1e-6);
      expect(Math.abs(at(399.99) / at(400) - 1)).toBeLessThan(1e-6);
    });

    it(`is continuous where the nucleate line starts for p = ${shape.p}`, () => {
      const corner = 100 * shape.r ** 2;
      expect(at(corner * 0.999999) / at(corner * 1.000001)).toBeCloseTo(1, 4);
      expect(at(corner / 2) / at(corner / 4)).toBeCloseTo(2 ** shape.n, 6);
    });
  }
});
