import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';

/**
 * Regime-hint calculator bands.
 * Water Leidenfrost excess is Incropera Fig. 10.4 at 1 atm (`FILM_BOILING.waterLeidenfrostExcess_K`).
 * The pressure band is the calculator reading of "about 1 atm", not a literature cutoff.
 */
export const HTC_HINT = {
  waterLeidenfrostPressure_Pa: STANDARD_CONDITIONS.PRESSURE_PA,
  waterLeidenfrostPressureAbsTol_Pa: 1325,
  missingBoilingPoint: 'Boiling point at the stated pressure is unavailable.',
  missingLeidenfrost: 'Leidenfrost temperature is unavailable; nucleate versus film is not named from surface temperature alone.',
  missingChf: 'Critical heat flux could not be evaluated.',
  missingSurfaceTemperature: 'Surface temperature is required for the regime hint.',
  saltThresholdUnknown: 'Salt-specific film-boiling suppression threshold is unknown.',
  solutionFilmRefused: 'Solution HTC does not offer film boiling.',
} as const;
