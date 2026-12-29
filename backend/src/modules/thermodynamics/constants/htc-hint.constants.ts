/**
 * Regime-hint calculator bands.
 * Leidenfrost temperature comes from `LeidenfrostGateService`.
 */
export const HTC_HINT = {
  missingBoilingPoint: 'Boiling point at the stated pressure is unavailable.',
  missingLeidenfrost: 'Leidenfrost temperature is unavailable; nucleate versus film is not named from surface temperature alone.',
  missingChf: 'Critical heat flux could not be evaluated.',
  missingSurfaceTemperature: 'Surface temperature is required for the regime hint.',
  missingNucleateMinimum: 'Kobasko nucleate-end temperature is unavailable.',
  saltThresholdUnknown: 'Salt-specific film-boiling suppression threshold is unknown.',
  solutionFilmRefused: 'Solution HTC does not offer film boiling.',
} as const;
