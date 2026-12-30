/** Wall properties required by a formula row. */
export type LeidenfrostWallProps = {
  lambda_W_mK: number;
  rho_kg_m3: number;
  cp_J_kgK: number;
  atomicWeight?: number;
};
