/**
 * Catalogue row for a compound that publishes solid thermal conductivity.
 */
export type CompoundSolidConductor = {
  compoundId: string;
  name: string;
  formula: string;
  group: string;
  /** True when the formula is a single element (Hill = displayFormula, e.g. Al). */
  elemental: boolean;
  /**
   * True when solid λ, ρ, and Cp are published so thermal diffusivity a = λ/(ρ·Cp)
   * can be computed (picker gate for thermal-distribution auto-fill).
   */
  canComputeDiffusivity: boolean;
  /** Union of published solid-λ equation windows [K], when min/max are set. */
  lambdaRange_K?: { min: number; max: number };
};
