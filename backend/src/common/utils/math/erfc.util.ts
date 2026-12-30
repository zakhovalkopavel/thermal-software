/**
 * Complementary error function.
 * Abramowitz and Stegun 7.1.26 rational approximation, adequate for the
 * Leidenfrost wall-property term.
 */
export function erfc(x: number): number {
  const z = Math.abs(x);
  const t = 1 / (1 + ERFC_P * z);
  const poly = ERFC_A.reduce((sum, coeff, index) => sum + coeff * t ** (index + 1), 0);
  const value = poly * Math.exp(-z * z);
  return x >= 0 ? value : 2 - value;
}

const ERFC_P = 0.3275911;
const ERFC_A = [
  0.254829592,
  -0.284496736,
  1.421413741,
  -1.453152027,
  1.061405429,
] as const;
