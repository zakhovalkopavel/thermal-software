import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { preselectHtcRegime } from './preselect-htc-regime.mapper';

describe('htc › preselect-regime', () => {
  it('switches a liquid to pool boiling and keeps the entered temperatures', () => {
    const draft = preselectHtcRegime(
      {
        ...HTC_DEFAULTS.draft,
        fluidMode: 'liquid',
        values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 373.15, T_surface_K: 388 },
      },
      'nucleate',
    );
    expect(draft.regime).toBe('nucleate');
    expect(draft.geometry).toBe('pool_boiling');
    expect(draft.values.T_fluid_K).toBe(373.15);
    expect(draft.values.T_surface_K).toBe(388);
    expect(draft.fluidMode).toBe('liquid');
  });

  it('keeps a convection pipe when the prediction is convection', () => {
    const draft = preselectHtcRegime(HTC_DEFAULTS.draft, 'convection');
    expect(draft.regime).toBe('convection');
    expect(draft.geometry).toBe('pipe_circular');
  });

  it('keeps solution nucleate on the vertical plate', () => {
    const draft = preselectHtcRegime({ ...HTC_DEFAULTS.draft, fluidMode: 'solution' }, 'nucleate');
    expect(draft.regime).toBe('nucleate');
    expect(draft.geometry).toBe('vertical_plate');
  });
});
