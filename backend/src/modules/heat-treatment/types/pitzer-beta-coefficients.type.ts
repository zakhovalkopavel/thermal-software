/**
 * Pitzer β₀, β₁, optional β₂, and C^φ as printed (`property` `pitzerBeta`).
 * Columns already include stoichiometric scale factors where the table does.
 */
export type PitzerBetaCoefficients = {
  beta0: number;
  beta1: number;
  beta2?: number;
  cPhi: number;
  sigma?: number;
};
