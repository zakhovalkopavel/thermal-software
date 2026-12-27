/** Resolved fluidized-bed props for Molerus Table 13.3 eq. 13.3.3. */
export type FluidizedBedProps = {
  d_p_m: number;
  rho_g: number;
  mu_g: number;
  lambda_g: number;
  Cp_g: number;
  rho_p: number;
  Cp_p: number;
  lambda_p: number;
  alpha_mf: number;
  U_m_s: number;
  U_mf_m_s: number;
  g_m_s2: number;
};
