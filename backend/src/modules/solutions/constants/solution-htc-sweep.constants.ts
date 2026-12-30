/** Messages and comparison slack of a solution HTC sweep. */
export const SOLUTION_HTC_SWEEP = {
  /** Wall above the nucleate ceiling [K]. */
  ceilingSlack_K: 1e-6,
  filmOmitted:
    'Past the nucleate ceiling. Film boiling is not offered for solutions.',
  missingBoiling: 'Solution boiling temperature is unknown',
} as const;
