import { PHYSICAL_CONSTANTS } from '../../../../src/common/thermal/constants/physical.constants';
import { TolubinskyKobasko } from '../../../../src/modules/solutions/utils/tolubinsky-kobasko';

describe('TolubinskyKobasko', () => {
  it('uses the printed water row at vanishing salt fraction', () => {
    expect(TolubinskyKobasko.bubbleGrowthRate('NaCl', 0)).toBeGreaterThan(0);
    expect(TolubinskyKobasko.bubbleGrowthRate('NaCl', 0.1)).toBeUndefined();
  });

  it('forms Nu, α, and capillary length from printed coefficients', () => {
    const capillary = TolubinskyKobasko.capillaryLength(0.072, 958, 0.6);
    expect(capillary).toBeCloseTo(
      Math.sqrt(0.072 / (PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2 * (958 - 0.6))),
      12,
    );
    const nu = TolubinskyKobasko.nusselt(1.2, 1.75);
    expect(nu).toBeGreaterThan(0);
    expect(TolubinskyKobasko.alphaFromNu(nu!, 0.68, capillary!)).toBeGreaterThan(0);
    expect(TolubinskyKobasko.capillaryLength(0, 958, 0.6)).toBeUndefined();
    expect(TolubinskyKobasko.nusselt(0, 1)).toBeUndefined();
    expect(TolubinskyKobasko.kFactor(0, 2e6, 0.6, 0.15)).toBeUndefined();
  });

  it('refuses an invalid Kobasko duration and interpolates Ω(Bi)', () => {
    expect(TolubinskyKobasko.duration(0, 0.0432, 0.018, 4e-6)).toBeUndefined();
    const rows = [{ Bi: 0.1, omega: 5.4 }, { Bi: 1, omega: 3.11 }, { Bi: 10, omega: 0.75 }];
    expect(TolubinskyKobasko.interpolateOmega(0.1, rows)).toBe(5.4);
    expect(TolubinskyKobasko.interpolateOmega(12, rows)).toBe(0.75);
    expect(TolubinskyKobasko.interpolateOmega(0.55, rows)).toBeGreaterThan(3.11);
    expect(TolubinskyKobasko.interpolateOmega(0, rows)).toBeUndefined();
  });
});
