/** Liquid properties required by a formula row. */
export type LeidenfrostLiquidProps = {
  compoundId: string;
  T_sat_K: number;
  criticalTemperature_K?: number;
  criticalPressure_Pa?: number;
  rho_kg_m3?: number;
  mu_Pa_s?: number;
  cp_J_kgK?: number;
  lambda_W_mK?: number;
  sigma_N_m?: number;
  h_fg_J_kg?: number;
  saturatedLiquidEnthalpy_J_kg?: number;
};
