/** Resolved fluidized-bed props for Molerus and VDI M5. */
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
  U_t_m_s: number;
  U_mf_supplied: boolean;
  voidage: number;
  g_m_s2: number;
  liquid: boolean;
  T_K: number;
  P_Pa: number;
  molarMass_kg_mol?: number;
  C_A?: number;
  emissivity?: number;
  T_surface_K?: number;
};
