/**
 * Fully resolved condensation film properties (SI) after hybrid auto + overrides.
 * All fields required — incomplete resolution must throw before Nu evaluation.
 */
export type CondensationFilmProps = {
  /** Liquid density ρ_l [kg/m³] */
  rho_l: number;
  /** Vapour density ρ_v [kg/m³] */
  rho_v: number;
  /** Liquid dynamic viscosity μ_l [Pa·s] */
  mu_l: number;
  /** Liquid thermal conductivity λ_l [W/(m·K)] */
  lambda_l: number;
  /** Liquid specific heat C_{p,l} [J/(kg·K)] */
  Cp_l: number;
  /** Latent heat of vaporization h_fg [J/kg] */
  h_fg: number;
  /** Saturation temperature [K] */
  T_sat_K: number;
  /** Wall / surface temperature [K] */
  T_wall_K: number;
  /** ΔT = T_sat − T_wall [K] */
  deltaT_K: number;
  /** Gravity [m/s²] */
  g_m_s2: number;
};
