import { JamialahmadiElectrolyteBoiling } from '../../../../src/modules/solutions/utils/jamialahmadi-electrolyte-boiling';
import { JamialahmadiBoilingInput } from '../../../../src/modules/solutions/types/jamialahmadi-boiling-input.type';

const INPUT: JamialahmadiBoilingInput = {
  solute: 'NaCl',
  concentrationKgM3: 20,
  densityKgM3: 970,
  latentHeatJKg: 2.257e6,
  reducedPressure: 101325 / 22055000,
  lambdaWmK: 0.68,
  heatCapacityJKgK: 4100,
  waterLambdaWmK: 0.68,
  waterDensityKgM3: 958,
  waterHeatCapacityJKgK: 4216,
};

describe('JamialahmadiElectrolyteBoiling', () => {
  it('covers the three printed salts inside Table 1', () => {
    expect(JamialahmadiElectrolyteBoiling.covers('NaCl', 20)).toBe(true);
    expect(JamialahmadiElectrolyteBoiling.covers('Na2SO4', 40)).toBe(true);
    expect(JamialahmadiElectrolyteBoiling.covers('KNO3', 70)).toBe(true);
    expect(JamialahmadiElectrolyteBoiling.covers('NaCl', 90)).toBe(false);
    expect(JamialahmadiElectrolyteBoiling.covers('KCl', 20)).toBe(false);
  });

  it('forms θ from eq. (23) with the printed β and B0', () => {
    const theta = JamialahmadiElectrolyteBoiling.theta(200000, 1000, 2.257e6);
    expect(theta).toBeGreaterThan(0.4);
    expect(theta).toBeLessThan(0.5);
  });

  it('returns a positive α from eq. (41) at a Table 1 heat flux', () => {
    const alpha = JamialahmadiElectrolyteBoiling.alphaAtHeatFlux(INPUT, 80000);
    expect(alpha).toBeGreaterThan(0);
    expect(Number.isFinite(alpha!)).toBe(true);
  });

  it('recovers α from the wall-to-bulk difference that matches a Table 1 heat flux', () => {
    const givenQ = 80000;
    const givenAlpha = JamialahmadiElectrolyteBoiling.alphaAtHeatFlux(INPUT, givenQ);
    expect(givenAlpha).toBeGreaterThan(0);
    const recovered = JamialahmadiElectrolyteBoiling.alphaFromSuperheat(INPUT, givenQ / givenAlpha!);
    expect(recovered).toBeGreaterThan(0);
    expect(recovered!).toBeCloseTo(givenAlpha!, 4);
  });

  it('refuses a heat flux outside Table 1', () => {
    expect(JamialahmadiElectrolyteBoiling.alphaAtHeatFlux(INPUT, 1000)).toBeUndefined();
  });

  it('refuses a superheat whose implied heat flux leaves Table 1', () => {
    expect(JamialahmadiElectrolyteBoiling.alphaFromSuperheat(INPUT, 30)).toBeUndefined();
  });
});
