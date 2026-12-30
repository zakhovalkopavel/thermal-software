/** Liquid properties at the mean of the bath and saturation temperatures. */
export type BoilingBathProps = {
  rho_kg_m3: number;
  mu_Pa_s: number;
  lambda_W_mK: number;
  cp_J_kgK: number;
  /** Volumetric expansion [1/K]. */
  beta_1_K: number;
};
