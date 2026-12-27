import { besselI1 } from './bessel-i1.util';

/**
 * Exponentially scaled I₁: exp(−|x|) I₁(x).
 * SciPy equivalent: scipy.special.i1e(x).
 */
export function besselI1Scaled(x: number): number {
  const ax = Math.abs(x);
  let value: number;
  if (ax < 3.75) {
    value = Math.exp(-ax) * besselI1(ax);
  } else {
    const t = 3.75 / ax;
    const poly = 0.39894228 + t * (-0.03988024 + t * (-0.00362018
      + t * (0.00163801 + t * (-0.01031555 + t * (0.02282967
      + t * (-0.02895312 + t * (0.01787654 + t * -0.00420059)))))));
    value = poly / Math.sqrt(ax);
  }
  return x < 0 ? -value : value;
}
