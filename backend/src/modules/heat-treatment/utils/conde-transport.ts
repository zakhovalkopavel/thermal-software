import { SolutionPropertyCorrelation } from '../types/solution-property-correlation.type';

/**
 * Conde density and surface tension.
 * Viscosity, conductivity and heat capacity stay refused: their pure-water
 * factors are an IAPWS appendix or a figure, and those coefficients are not
 * in the registered correlation.
 */
export class CondeTransport {
  /** Printed water-density exponents on τ = 1 − θ (Conde density section). */
  private static readonly WATER_DENSITY_EXPONENTS = [
    1 / 3, 2 / 3, 5 / 3, 16 / 3, 43 / 3, 110 / 3,
  ] as const;

  /** mN/m → N/m. σ₀ is printed in mN/m; the dataset unit is N/m. */
  private static readonly MILLI = 1e-3;

  static density(
    xi: number,
    theta: number,
    correlation: SolutionPropertyCorrelation,
  ): number | undefined {
    const rho = correlation.coefficients.rho;
    const water = CondeTransport.record(correlation.auxiliaries?.waterDensity);
    const b = water?.B;
    const rhoCritical = water?.rhoCritical;
    if (!Array.isArray(rho) || !Array.isArray(b) || typeof rhoCritical !== 'number') {
      return undefined;
    }
    if (!(theta > 0) || !(theta < 1) || xi >= 1) return undefined;
    const tau = 1 - theta;
    let rhoWater = 1;
    CondeTransport.WATER_DENSITY_EXPONENTS.forEach((exponent, index) => {
      const coeff = b[index];
      if (typeof coeff === 'number') rhoWater += coeff * tau ** exponent;
    });
    rhoWater *= rhoCritical;
    const ratio = xi / (1 - xi);
    const factor = rho.reduce((sum, coeff, index) => {
      if (typeof coeff !== 'number') return sum;
      return sum + coeff * ratio ** index;
    }, 0);
    return rhoWater * factor;
  }

  static surfaceTension(
    xi: number,
    theta: number,
    correlation: SolutionPropertyCorrelation,
  ): number | undefined {
    const water = CondeTransport.record(correlation.auxiliaries?.waterSurfaceTension);
    const sigma0 = water?.sigma0;
    const b = water?.b;
    const mu = water?.mu;
    const s1 = correlation.coefficients.sigma1;
    const s2 = correlation.coefficients.sigma2;
    const s3 = correlation.coefficients.sigma3;
    const s4 = correlation.coefficients.sigma4;
    const s5 = correlation.coefficients.sigma5;
    if (
      typeof sigma0 !== 'number' || typeof b !== 'number' || typeof mu !== 'number'
      || typeof s1 !== 'number' || typeof s2 !== 'number' || typeof s3 !== 'number'
      || typeof s4 !== 'number' || typeof s5 !== 'number'
    ) {
      return undefined;
    }
    if (!(theta > 0) || !(theta < 1)) return undefined;
    const oneMinus = 1 - theta;
    const sigmaWater = sigma0 * (1 - b * oneMinus) * oneMinus ** mu;
    const factor = 1 + s1 * xi + s2 * xi * theta + s3 * xi * theta ** 2
      + s4 * xi ** 2 + s5 * xi ** 3;
    return sigmaWater * factor * CondeTransport.MILLI;
  }

  private static record(value: unknown): Record<string, unknown> | undefined {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined;
    return value as Record<string, unknown>;
  }
}
