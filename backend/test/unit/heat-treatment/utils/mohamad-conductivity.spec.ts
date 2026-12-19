import { SOLUTION_DATA_MODEL } from '../../../../src/modules/heat-treatment/constants/solution-data-model.constants';
import { MagomedovConductivity } from '../../../../src/modules/heat-treatment/utils/magomedov-conductivity';
import { MohamadConductivity } from '../../../../src/modules/heat-treatment/utils/mohamad-conductivity';
import { SolutionDataStore } from '../../../../src/modules/heat-treatment/utils/solution-data-store';

describe('MohamadConductivity', () => {
  const mohamad = SolutionDataStore.loadModelFile(
    'thermalConductivity',
    SOLUTION_DATA_MODEL.MOHAMAD_2022,
  )!;
  const magomedov = SolutionDataStore.loadModelFile(
    'thermalConductivity',
    SOLUTION_DATA_MODEL.MAGOMEDOV_1998,
  )!;

  it('matches the single-salt formula when a mixture has one system', () => {
    const nacl = mohamad.systems?.find((row) => row.formula === 'NaCl');
    const single = MohamadConductivity.system(10, 298.15, 0.101325, nacl!, mohamad, magomedov);
    const mixed = MohamadConductivity.mixture(
      [{ a: nacl!.a as number, massPercent: 10 }],
      298.15,
      0.101325,
      mohamad,
      magomedov,
    );
    expect(single).toBeGreaterThan(0);
    expect(mixed).toBeCloseTo(single as number, 10);
  });

  it('evaluates a two-salt mixture and refuses a missing coefficient', () => {
    const nacl = mohamad.systems?.find((row) => row.formula === 'NaCl');
    const kcl = mohamad.systems?.find((row) => row.formula === 'KCl');
    const value = MohamadConductivity.mixture(
      [
        { a: nacl!.a as number, massPercent: 5 },
        { a: kcl!.a as number, massPercent: 5 },
      ],
      298.15,
      0.101325,
      mohamad,
      magomedov,
    );
    const water = MagomedovConductivity.waterPolynomial(
      298.15,
      0.101325,
      [],
      magomedov.constants as never,
    );
    expect(value).toBeGreaterThan(0);
    expect(value).toBeLessThan(water);
    expect(MohamadConductivity.mixture([], 298.15, 0.101325, mohamad, magomedov)).toBeUndefined();
  });
});
