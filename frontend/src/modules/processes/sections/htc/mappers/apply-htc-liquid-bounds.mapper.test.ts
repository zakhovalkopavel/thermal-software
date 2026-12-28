import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { HTC_UI } from '../constants/htc-ui.constants';
import { applyHtcLiquidBounds } from './apply-htc-liquid-bounds.mapper';

const WATER = {
  source: 'compound' as const,
  id: 'water',
  label: 'water',
  formula: 'H2O',
  displayFormula: 'H2O',
  cas: '7732-18-5',
};

describe('htc › apply-liquid-bounds', () => {
  it('fills convection temperatures from the selected liquid window', () => {
    const draft = applyHtcLiquidBounds(
      {
        ...HTC_DEFAULTS.draft,
        fluidMode: 'liquid',
        liquidCompound: WATER,
        values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: null, T_surface_K: null },
      },
      { capable: true, Tmin_K: 273.15, Tmax_K: 373.14 },
    );
    expect(draft.values.T_fluid_K).toBe(HTC_UI.solutionBath_K);
    expect(draft.values.T_surface_K).toBe(HTC_UI.solutionBath_K + HTC_UI.solutionSweepDeltaT_K);
  });

  it('leaves nucleate temperatures unchanged', () => {
    const draft = {
      ...HTC_DEFAULTS.draft,
      fluidMode: 'liquid' as const,
      regime: 'nucleate' as const,
      values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 373.15, T_surface_K: 385 },
    };
    expect(applyHtcLiquidBounds(draft, { capable: true, Tmin_K: 273.15, Tmax_K: 373.14 })).toBe(draft);
  });

  it('ignores a liquid window that belongs to another compound', () => {
    const draft = {
      ...HTC_DEFAULTS.draft,
      fluidMode: 'liquid' as const,
      liquidCompound: WATER,
      values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 293.15, T_surface_K: 313.15 },
    };
    expect(
      applyHtcLiquidBounds(draft, {
        id: 'sodium',
        capable: true,
        Tmin_K: 370.98,
        Tmax_K: 1157.12,
      }),
    ).toBe(draft);
  });
});
