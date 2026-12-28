import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { applyHtcRegime } from './htc-regime-draft.mapper';

describe('htc › regime-draft', () => {
  it('switches nucleate boiling to water pool geometry', () => {
    const draft = applyHtcRegime(HTC_DEFAULTS.draft, 'nucleate');
    expect(draft.regime).toBe('nucleate');
    expect(draft.geometry).toBe('pool_boiling');
    expect(draft.fluidMode).toBe('liquid');
    expect(draft.liquidCompound?.id).toBe('water');
    expect(draft.values.T_fluid_K).toBe(373);
    expect(draft.values.T_surface_K).toBe(385);
    expect(draft.transferSide).toBe('external');
  });

  it('keeps solution nucleate on the vertical plate', () => {
    const draft = applyHtcRegime({ ...HTC_DEFAULTS.draft, fluidMode: 'solution' }, 'nucleate');
    expect(draft.regime).toBe('nucleate');
    expect(draft.geometry).toBe('vertical_plate');
    expect(draft.fluidMode).toBe('solution');
  });

  it('does not offer film or condensation for a solution', () => {
    const draft = applyHtcRegime({ ...HTC_DEFAULTS.draft, fluidMode: 'solution' }, 'film');
    expect(draft.regime).toBe('convection');
    expect(draft.geometry).toBe('vertical_plate');
  });

  it('returns convection from a boiling geometry to the pipe default', () => {
    const nucleate = applyHtcRegime(HTC_DEFAULTS.draft, 'nucleate');
    const convection = applyHtcRegime(nucleate, 'convection');
    expect(convection.regime).toBe('convection');
    expect(convection.geometry).toBe('pipe_circular');
  });
});
