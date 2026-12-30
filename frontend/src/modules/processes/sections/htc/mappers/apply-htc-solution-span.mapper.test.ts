import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { applyHtcSolutionSpan } from './apply-htc-solution-span.mapper';

describe('htc › apply-solution-span', () => {
  it('keeps a bath that already sits inside the solution window', () => {
    const draft = {
      ...HTC_DEFAULTS.draft,
      fluidMode: 'solution' as const,
      values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 293.15, T_surface_K: 313.15 },
    };
    expect(applyHtcSolutionSpan(draft, { capable: true, Tmin_K: 273.15, Tmax_K: 375 })).toBe(draft);
  });

  it('presets the bath when a leftover gas temperature is outside the window', () => {
    const draft = applyHtcSolutionSpan(
      {
        ...HTC_DEFAULTS.draft,
        fluidMode: 'solution',
        values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 1200, T_surface_K: 800 },
      },
      { capable: true, Tmin_K: 273.15, Tmax_K: 375 },
    );
    expect(draft.values.T_fluid_K).toBe(293);
    expect(draft.values.T_surface_K).toBe(313);
  });
});
