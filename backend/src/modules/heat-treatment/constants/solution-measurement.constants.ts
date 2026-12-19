/**
 * Match windows and SI conversion for solution-data experimental tables.
 */
export const SOLUTION_MEASUREMENT = {
  /** |T_query − T_point| treated as the same tabulated temperature [K]. */
  TEMPERATURE_MATCH_K: 0.05,
  /** |ξ_query − ξ_point| treated as the same composition [-]. */
  MASS_FRACTION_MATCH: 1e-3,
  CELSIUS_OFFSET_K: 273.15,
  /** Wolf / A2 water–salt tables are printed at 20 °C. */
  WATER_SALT_TEMPERATURE_K: 293.15,
  WATER_SALT_SOURCE: 'water-salt-solutions',
  PERCENT_PER_FRACTION: 100,
  MPA_S_TO_PA_S: 1e-3,
  KJ_TO_J: 1e3,
  MPA_TO_PA: 1e6,
  /** |P_query − P_point| kept as the same pressure [Pa]. */
  PRESSURE_MATCH_PA: 5e4,
  DISTANCE_TEMPERATURE_SCALE_K: 1,
  DISTANCE_FRACTION_SCALE: 0.01,
} as const;
