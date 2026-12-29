import type { CompoundSelection } from '../../../../../materials';

const water: Extract<CompoundSelection, { source: 'compound' }> = {
  source: 'compound',
  id: 'water',
  label: 'Water',
  formula: 'H2O',
  displayFormula: 'H2O',
  cas: '7732-18-5',
};

/** CHF / MHF tab defaults. Saturation temperature follows the chosen liquid. */
export const CHF_DEFAULTS = {
  water,
  geometry: 'large_plate' as const,
  T_sat_K: 373.15,
  P_Pa: 101325,
  deltaT_sub_K: 0,
} as const;
