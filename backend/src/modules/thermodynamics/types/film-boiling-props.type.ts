/**
 * Resolved film-boiling properties. Vapour at T_film; liquid density at T_sat.
 */
export type FilmBoilingProps = {
  rho_l: number;
  rho_v: number;
  mu_v: number;
  lambda_v: number;
  Cp_v: number;
  h_fg: number;
  T_sat_K: number;
  T_wall_K: number;
  deltaT_K: number;
  T_film_K: number;
  g_m_s2: number;
  sigma?: number;
  emissivity?: number;
};
