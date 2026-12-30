import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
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
    expect(draft.values.T_fluid_K).toBe(293);
    expect(draft.values.T_surface_K).toBe(313);
  });

  it('keeps a nucleate bath that already sits inside the liquid window', () => {
    const draft = {
      ...HTC_DEFAULTS.draft,
      fluidMode: 'liquid' as const,
      regime: 'nucleate' as const,
      liquidCompound: WATER,
      values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 373.15, T_surface_K: 385 },
    };
    expect(applyHtcLiquidBounds(draft, { capable: true, Tmin_K: 273.15, Tmax_K: 373.14 })).toBe(draft);
  });

  it('clamps a nucleate bath above the liquid ceiling to Tmax', () => {
    const draft = applyHtcLiquidBounds(
      {
        ...HTC_DEFAULTS.draft,
        fluidMode: 'liquid',
        regime: 'nucleate',
        liquidCompound: WATER,
        values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 400, T_surface_K: 420 },
      },
      { capable: true, Tmin_K: 273.15, Tmax_K: 373.14 },
    );
    expect(draft.values.T_fluid_K).toBe(373);
    expect(draft.values.T_surface_K).toBe(420);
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
