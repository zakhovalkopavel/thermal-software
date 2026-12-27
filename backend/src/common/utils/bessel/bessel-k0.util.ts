import { besselI0 } from './bessel-i0.util';

/**
 * Modified Bessel function of the second kind, order 0: K₀(x).
 * SciPy equivalent: scipy.special.k0(x). Valid for x > 0.
 * Polynomial approximation, Abramowitz and Stegun 9.8.5–9.8.6.
 */
export function besselK0(x: number): number {
  if (x <= 0) throw new RangeError('besselK0: x must be > 0');
  if (x <= 2) {
    const t = (x / 2) ** 2;
    return -Math.log(x / 2) * besselI0(x) - 0.57721566 + t * (0.42278420
      + t * (0.23069756 + t * (0.03488590 + t * (0.00262698
      + t * (0.00010750 + t * 0.00000740)))));
  }
  const t = 2 / x;
  const poly = 1.25331414 + t * (-0.07832358 + t * (0.02189568
    + t * (-0.01062446 + t * (0.00587872 + t * (-0.00251540 + t * 0.00053208)))));
  return (Math.exp(-x) / Math.sqrt(x)) * poly;
}
