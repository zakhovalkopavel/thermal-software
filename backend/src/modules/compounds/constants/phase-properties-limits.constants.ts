/** Request limits of `POST /compounds/:id/phase-properties`. */
export const PHASE_PROPERTIES_LIMITS = {
  minTemperature_K: 1,
  /** One more than the 100-interval sweep of the calculator, so both ends fit. */
  maxTemperatures: 101,
} as const;
