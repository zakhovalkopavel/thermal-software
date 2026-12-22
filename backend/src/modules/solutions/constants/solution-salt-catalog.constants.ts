/**
 * Filters for the aqueous-salt picker. Coverage is a method coefficient set,
 * a measured solution-data property, or a confirmed calculation-ready diagram.
 */
export const SOLUTION_SALT_CATALOG = {
  MIXTURE_SEPARATOR: '-',
  FORMULA_PATTERN: /^[A-Za-z0-9()]+$/,
  NON_SALT_IDS: ['H2O', 'CO2', 'SO2', 'NH3', 'H2O2', 'Al2O3'] as const,
  OCR_JUNK_IDS: [
    'Cal2',
    'Lil',
    'NH3Br',
    'NH3Cl',
    'NH3I',
    'NH3NO3',
    'NH4)2SO4',
  ] as const,
  /** Zemaitis / Conde activity folders count as method coverage. */
  ACTIVITY_MODEL_PROPERTIES: [
    'activity',
    'bromley-b',
    'bromley-ion',
    'chen-tau',
    'meissner-q',
    'pitzer-beta',
    'pitzer-beta-derivative',
    'water-activity',
    'solubility-boundary',
    'vapor-pressure',
  ] as const,
} as const;
