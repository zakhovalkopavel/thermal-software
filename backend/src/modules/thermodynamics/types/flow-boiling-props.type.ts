/** Resolved in-tube saturated flow-boiling props. */
export type FlowBoilingProps = {
  rho_l: number;
  rho_v: number;
  mu_l: number;
  lambda_l: number;
  Cp_l: number;
  h_fg: number;
  G_kg_m2s: number;
  x: number;
  q_W_m2: number;
  D_m: number;
  horizontal: boolean;
  F_fl: number;
  g_m_s2: number;
};
