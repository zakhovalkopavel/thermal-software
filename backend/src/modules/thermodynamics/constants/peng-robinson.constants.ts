/**
 * Peng–Robinson (1976) EOS coefficients.
 * Refs: [Poling5] §4; Peng & Robinson, Ind. Eng. Chem. Fundam. 15 (1976).
 */
export const PENG_ROBINSON = {
  /** a_c = Ω_a R² T_c² / P_c */
  OMEGA_A: 0.45724,
  /** b = Ω_b R T_c / P_c */
  OMEGA_B: 0.07780,
  /** κ = κ0 + κ1 ω − κ2 ω² */
  KAPPA_0: 0.37464,
  KAPPA_1: 1.54226,
  KAPPA_2: 0.26992,
  /** brentq tolerance on compressibility factor Z [-] */
  BRENTQ_TOL_Z: 1e-12,
  /** Lower Z bracket just above B */
  Z_BRACKET_EPS: 1e-8,
  /** Initial upper Z bracket spanning vapor Z ≈ 1 */
  Z_BRACKET_HIGH: 3,
  /** Max expansions of the Z bracket when no real root is found */
  Z_BRACKET_EXPAND_MAX: 12,
  /**
   * Segments used to locate every real root of the PR cubic in [B+ε, hi].
   * Subcritical isotherms can have three roots; the gas branch is the largest Z.
   */
  Z_SCAN_SEGMENTS: 64,
  /** Merge roots closer than this |ΔZ| (duplicate scan hits) */
  Z_ROOT_MERGE: 1e-6,
} as const;
