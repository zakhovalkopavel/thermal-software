import { PropertyRangeFlag } from '../../../../src/modules/heat-treatment/enums/property-range-flag.enum';
import { SolutionSinglePropertyService } from '../../../../src/modules/heat-treatment/services/solution-single-property.service';
import { AQUEOUS_DIAGRAM } from '../../../../src/modules/solutions/constants/aqueous-diagram.constants';
import { SolutionExpansionService } from '../../../../src/modules/solutions/services/solution-expansion.service';

function stubDensity(density: (temperatureK: number) => number | undefined): SolutionSinglePropertyService {
  return {
    evaluate: (_property: unknown, query: { temperatureK: number }) => {
      const value = density(query.temperatureK);
      return {
        result: value === undefined
          ? { flag: PropertyRangeFlag.Refused, value: null }
          : { flag: PropertyRangeFlag.InRange, value },
      };
    },
  } as unknown as SolutionSinglePropertyService;
}

describe('SolutionExpansionService', () => {
  const t0 = 293.15;
  const rho0 = 1100;
  const betaTrue = 4.5e-4;
  const linear = (temperatureK: number) => rho0 * (1 - betaTrue * (temperatureK - t0));

  it('recovers β from the primary central-difference step', () => {
    const service = new SolutionExpansionService(stubDensity(linear));
    expect(service.beta('NaCl', 0.1, t0, 101325)).toBeCloseTo(betaTrue, 10);
  });

  it('falls back to the smaller step when a primary neighbour is refused', () => {
    const service = new SolutionExpansionService(stubDensity((temperatureK) => {
      if (Math.abs(temperatureK - (t0 + AQUEOUS_DIAGRAM.BETA_DELTA_T_K)) < 1e-9) return undefined;
      if (Math.abs(temperatureK - (t0 - AQUEOUS_DIAGRAM.BETA_DELTA_T_K)) < 1e-9) return undefined;
      return linear(temperatureK);
    }));
    expect(service.beta('NaCl', 0.1, t0, 101325)).toBeCloseTo(betaTrue, 8);
  });

  it('refuses β when both steps fail or a non-positive β is not a density rise', () => {
    const missing = new SolutionExpansionService(stubDensity(() => undefined));
    expect(missing.beta('NaCl', 0.1, t0, 101325)).toBeUndefined();
    const flat = new SolutionExpansionService(stubDensity(() => rho0));
    expect(flat.beta('NaCl', 0.1, t0, 101325)).toBeUndefined();
    const rising = new SolutionExpansionService(stubDensity((temperatureK) => (
      rho0 * (1 + betaTrue * (temperatureK - t0))
    )));
    expect(rising.beta('NaCl', 0.1, t0, 101325)).toBeLessThan(0);
  });
});
