import { MIKHEEV_EPSILON_L } from '../constants/mikheev-epsilon-l.constants';

/**
 * Closed approximation of Mikheev Table 3-1 thermal-entry factor ε_l.
 *
 * ε_l = 1 + 17.2 · Re^(−0.354) · (l/d)^(−0.337) · (1 − (l/d)/50)^1.19
 * for 1 ≤ l/d ≤ 50. For l/d ≥ 50, ε_l = 1.
 *
 * Source table: Mikheev1977 p. 90 Table 3-1. The closed form is a fit of that
 * table, not a printed Mikheev equation.
 */
export function mikheevEpsilonL(reynolds: number, lengthDiameter: number): number {
  if (!(reynolds > 0) || !(lengthDiameter > 0)) {
    return MIKHEEV_EPSILON_L.FULLY_DEVELOPED_VALUE;
  }
  if (lengthDiameter >= MIKHEEV_EPSILON_L.FULLY_DEVELOPED_LENGTH_DIAMETER) {
    return MIKHEEV_EPSILON_L.FULLY_DEVELOPED_VALUE;
  }

  const lengthDiameterFit = Math.max(
    lengthDiameter,
    MIKHEEV_EPSILON_L.MIN_LENGTH_DIAMETER,
  );
  const fade =
    1 -
    lengthDiameterFit / MIKHEEV_EPSILON_L.FULLY_DEVELOPED_LENGTH_DIAMETER;

  return (
    MIKHEEV_EPSILON_L.FULLY_DEVELOPED_VALUE +
    MIKHEEV_EPSILON_L.PREFACTOR *
      Math.pow(reynolds, MIKHEEV_EPSILON_L.REYNOLDS_EXPONENT) *
      Math.pow(lengthDiameterFit, MIKHEEV_EPSILON_L.LENGTH_DIAMETER_EXPONENT) *
      Math.pow(fade, MIKHEEV_EPSILON_L.FADE_EXPONENT)
  );
}
