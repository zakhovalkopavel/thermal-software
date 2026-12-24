import { MIKHEEV_PIPE } from '../../../../src/modules/thermodynamics/constants/mikheev-pipe.constants';
import { pipeDuctNu } from '../../../../src/modules/thermodynamics/utils/nu-formulas/pipe-duct.nu';
import { mikheevEpsilonL } from '../../../../src/modules/thermodynamics/utils/mikheev-epsilon-l.util';

describe('pipeDuctNu.mikheev', () => {
  const reynolds = 1e5;
  const lengthDiameter = 50;
  const prWall = 1;

  function printedNu(prandtl: number): number {
    return (
      MIKHEEV_PIPE.PREFACTOR *
      Math.pow(reynolds, MIKHEEV_PIPE.REYNOLDS_EXPONENT) *
      Math.pow(prandtl, MIKHEEV_PIPE.PRANDTL_EXPONENT) *
      Math.pow(prandtl / prWall, MIKHEEV_PIPE.PRANDTL_RATIO_EXPONENT) *
      mikheevEpsilonL(reynolds, lengthDiameter)
    );
  }

  it('uses the printed 0.021 prefactor for Pr ≤ 2', () => {
    const prandtl = 0.7;
    expect(pipeDuctNu.mikheev(reynolds, prandtl, lengthDiameter, prWall)).toBeCloseTo(
      printedNu(prandtl),
      12,
    );
  });

  it('uses the printed 0.021 prefactor for Pr > 2', () => {
    const prandtl = 7;
    expect(pipeDuctNu.mikheev(reynolds, prandtl, lengthDiameter, prWall)).toBeCloseTo(
      printedNu(prandtl),
      12,
    );
    const dittusLike = 0.023 / MIKHEEV_PIPE.PREFACTOR;
    expect(pipeDuctNu.mikheev(reynolds, prandtl, lengthDiameter, prWall)).toBeLessThan(
      printedNu(prandtl) * dittusLike,
    );
  });
});
