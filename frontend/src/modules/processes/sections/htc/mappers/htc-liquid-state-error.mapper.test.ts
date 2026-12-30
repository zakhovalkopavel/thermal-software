import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { htcLiquidStateError } from './htc-liquid-state-error.mapper';

const WATER = {
  source: 'compound' as const,
  id: 'water',
  label: 'water',
  formula: 'H2O',
  displayFormula: 'H2O',
  cas: '7732-18-5',
};

describe('htc › liquid-state-error', () => {
  it('reports a liquid bath outside the window', () => {
    const error = htcLiquidStateError(
      {
        ...HTC_DEFAULTS.draft,
        fluidMode: 'liquid',
        liquidCompound: WATER,
        values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 400 },
      },
      { capable: true, Tmin_K: 273.15, Tmax_K: 373.14 },
    );
    expect(error).toMatch(/not liquid/);
  });

  it('stays silent when the bath is inside the window', () => {
    expect(
      htcLiquidStateError(
        {
          ...HTC_DEFAULTS.draft,
          fluidMode: 'liquid',
          liquidCompound: WATER,
          values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 293.15 },
        },
        { capable: true, Tmin_K: 273.15, Tmax_K: 373.14 },
      ),
    ).toBeNull();
  });
});
