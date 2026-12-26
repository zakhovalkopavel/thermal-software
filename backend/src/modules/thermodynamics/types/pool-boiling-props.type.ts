import { StephanFluidClass } from '../enums/stephan-fluid-class.enum';

/**
 * Resolved nucleate pool-boiling properties at saturation.
 */
export type PoolBoilingProps = {
  rho_l: number;
  rho_v: number;
  mu_l: number;
  lambda_l: number;
  Cp_l: number;
  sigma: number;
  h_fg: number;
  Pc_Pa: number;
  Mr_kg_mol: number;
  T_sat_K: number;
  T_wall_K: number;
  deltaT_K: number;
  P_Pa: number;
  g_m_s2: number;
  Csf: number;
  n: number;
  Rp_um: number;
  copperCylinder: boolean;
  alpha0_W_m2K?: number;
  Ra_um: number;
  capillaryLength_m: number;
  isWater: boolean;
  stephanClass?: StephanFluidClass;
  wallLambda_W_mK?: number;
  wallRho_kg_m3?: number;
  wallCp_J_kgK?: number;
};
