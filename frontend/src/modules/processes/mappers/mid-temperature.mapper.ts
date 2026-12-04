/** Integer midpoint of a temperature interval [°C]; null if either end is missing. */
export function toMidTemperature_C(
  T_a_C: number | null | undefined,
  T_b_C: number | null | undefined,
): number | null {
  if (T_a_C == null || T_b_C == null || !Number.isFinite(T_a_C) || !Number.isFinite(T_b_C)) {
    return null;
  }
  return Math.round((T_a_C + T_b_C) / 2);
}
