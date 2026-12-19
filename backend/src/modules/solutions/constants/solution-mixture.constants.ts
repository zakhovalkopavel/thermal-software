/**
 * Mixture evaluation limits and Magomedov thermal-conductivity model id.
 */
export const SOLUTION_MIXTURE = {
  MIN_COMPONENTS: 2,
  MAGOMEDOV_MODEL: 'magomedov-1998',
  MOHAMAD_MODEL: 'mohamad-2022',
  LALIBERTE_MODEL: 'laliberte-2009',
  PA_PER_MPA: 1e6,
  CELSIUS_OFFSET_K: 273.15,
} as const;
