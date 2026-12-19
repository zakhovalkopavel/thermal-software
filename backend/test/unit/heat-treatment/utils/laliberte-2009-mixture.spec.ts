import { SOLUTION_DATA_MODEL } from '../../../../src/modules/heat-treatment/constants/solution-data-model.constants';
import { Laliberte2009 } from '../../../../src/modules/heat-treatment/utils/laliberte-2009';
import { Laliberte2009Mixture } from '../../../../src/modules/heat-treatment/utils/laliberte-2009-mixture';
import { SolutionDataCoverage } from '../../../../src/modules/heat-treatment/utils/solution-data-coverage';

describe('Laliberte2009Mixture', () => {
  const naclDensity = SolutionDataCoverage.coefficientsBlock(
    'NaCl',
    'density',
    SOLUTION_DATA_MODEL.LALIBERTE_2009,
  )!;
  const kclDensity = SolutionDataCoverage.coefficientsBlock(
    'KCl',
    'density',
    SOLUTION_DATA_MODEL.LALIBERTE_2009,
  )!;

  it('matches the single-salt NaCl density when the only salt is split into two identical rows', () => {
    const single = Laliberte2009.density(0.1, 25, naclDensity);
    const mixed = Laliberte2009Mixture.density(
      [
        { massFraction: 0.04, block: naclDensity },
        { massFraction: 0.06, block: naclDensity },
      ],
      25,
    );
    expect(single).toBeCloseTo(1068.9098101601217, 6);
    expect(mixed).toBeCloseTo(single as number, 8);
  });

  it('evaluates NaCl + KCl density, viscosity, and heat capacity at 25 °C', () => {
    const naclViscosity = SolutionDataCoverage.coefficientsBlock(
      'NaCl',
      'viscosity',
      SOLUTION_DATA_MODEL.LALIBERTE_2009,
    )!;
    const kclViscosity = SolutionDataCoverage.coefficientsBlock(
      'KCl',
      'viscosity',
      SOLUTION_DATA_MODEL.LALIBERTE_2009,
    )!;
    const naclCp = SolutionDataCoverage.coefficientsBlock(
      'NaCl',
      'heatCapacity',
      SOLUTION_DATA_MODEL.LALIBERTE_2009,
    )!;
    const kclCp = SolutionDataCoverage.coefficientsBlock(
      'KCl',
      'heatCapacity',
      SOLUTION_DATA_MODEL.LALIBERTE_2009,
    )!;
    const density = Laliberte2009Mixture.density(
      [
        { massFraction: 0.05, block: naclDensity },
        { massFraction: 0.05, block: kclDensity },
      ],
      25,
    );
    const viscosity = Laliberte2009Mixture.viscosity(
      [
        { massFraction: 0.05, block: naclViscosity },
        { massFraction: 0.05, block: kclViscosity },
      ],
      25,
    );
    const heatCapacity = Laliberte2009Mixture.heatCapacity(
      [
        { massFraction: 0.05, block: naclCp },
        { massFraction: 0.05, block: kclCp },
      ],
      25,
    );
    expect(density).toBeGreaterThan(1000);
    expect(viscosity).toBeGreaterThan(0);
    expect(heatCapacity).toBeGreaterThan(3000);
    expect(heatCapacity).toBeLessThan(4200);
  });

  it('refuses a total mass fraction above a salt fit window', () => {
    expect(Laliberte2009Mixture.density(
      [
        { massFraction: 0.2, block: naclDensity },
        { massFraction: 0.2, block: kclDensity },
      ],
      25,
    )).toBeUndefined();
  });
});
