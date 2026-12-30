import { densityExpansion } from '../../../../src/modules/solutions/utils/density-expansion.util';

describe('densityExpansion', () => {
  it('recovers β_true from a linear density ρ = ρ0 (1 − β_true (T − T0))', () => {
    const rho0 = 1100;
    const betaTrue = 4.5e-4;
    const t0 = 293.15;
    const deltaT = 0.5;
    const rho = (temperatureK: number) => rho0 * (1 - betaTrue * (temperatureK - t0));
    const recovered = densityExpansion(rho(t0), rho(t0 + deltaT), rho(t0 - deltaT), deltaT);
    expect(recovered).toBeCloseTo(betaTrue, 10);
  });

  it('refuses a non-positive density or step', () => {
    expect(densityExpansion(0, 1, 1, 0.5)).toBeUndefined();
    expect(densityExpansion(1000, 999, 1001, 0)).toBeUndefined();
  });
});
