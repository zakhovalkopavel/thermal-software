import { besselK1 } from './bessel-k1.util';

/**
 * Exponentially scaled K₁: exp(x) K₁(x).
 * SciPy equivalent: scipy.special.k1e(x). Valid for x > 0.
 */
export function besselK1Scaled(x: number): number {
  if (x <= 0) throw new RangeError('besselK1Scaled: x must be > 0');
  if (x <= 2) return Math.exp(x) * besselK1(x);
  const t = 2 / x;
  const poly = 1.25331414 + t * (0.23498619 + t * (-0.03655620
    + t * (0.01504268 + t * (-0.00780353 + t * (0.00325614 + t * -0.00068245)))));
  return poly / Math.sqrt(x);
}
