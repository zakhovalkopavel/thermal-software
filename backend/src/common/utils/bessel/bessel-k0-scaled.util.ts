import { besselK0 } from './bessel-k0.util';

/**
 * Exponentially scaled K₀: exp(x) K₀(x).
 * SciPy equivalent: scipy.special.k0e(x). Valid for x > 0.
 */
export function besselK0Scaled(x: number): number {
  if (x <= 0) throw new RangeError('besselK0Scaled: x must be > 0');
  if (x <= 2) return Math.exp(x) * besselK0(x);
  const t = 2 / x;
  const poly = 1.25331414 + t * (-0.07832358 + t * (0.02189568
    + t * (-0.01062446 + t * (0.00587872 + t * (-0.00251540 + t * 0.00053208)))));
  return poly / Math.sqrt(x);
}
