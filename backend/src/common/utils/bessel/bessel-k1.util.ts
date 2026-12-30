import { besselI1 } from './bessel-i1.util';

/**
 * Modified Bessel function of the second kind, order 1: K₁(x).
 * SciPy equivalent: scipy.special.k1(x). Valid for x > 0.
 * Polynomial approximation, Abramowitz and Stegun 9.8.7–9.8.8.
 */
export function besselK1(x: number): number {
  if (x <= 0) throw new RangeError('besselK1: x must be > 0');
  if (x <= 2) {
    const t = (x / 2) ** 2;
    const poly = 1 + t * (0.15443144 + t * (-0.67278579 + t * (-0.18156897
      + t * (-0.01919402 + t * (-0.00110404 + t * -0.00004686)))));
    return Math.log(x / 2) * besselI1(x) + poly / x;
  }
  const t = 2 / x;
  const poly = 1.25331414 + t * (0.23498619 + t * (-0.03655620
    + t * (0.01504268 + t * (-0.00780353 + t * (0.00325614 + t * -0.00068245)))));
  return (Math.exp(-x) / Math.sqrt(x)) * poly;
}
