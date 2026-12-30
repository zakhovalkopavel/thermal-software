import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { applyHtcRegime } from './htc-regime-draft.mapper';

describe('htc › regime-draft', () => {
  it('switches nucleate boiling to water and keeps the object geometry', () => {
    const draft = applyHtcRegime(HTC_DEFAULTS.draft, 'nucleate');
    expect(draft.regime).toBe('nucleate');
    expect(draft.geometry).toBe('pipe_circular');
    expect(draft.fluidMode).toBe('liquid');
    expect(draft.liquidCompound?.id).toBe('water');
    expect(draft.values.T_fluid_K).toBe(373);
    expect(draft.values.T_surface_K).toBe(385);
    expect(draft.transferSide).toBe('internal');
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

  it('keeps the fluidized-bed tab on the bed geometry', () => {
    const bed = applyHtcRegime(
      { ...HTC_DEFAULTS.draft, fluidMode: 'fluidized', geometry: 'fluidized_bed', dims: { a: 0.001 } },
      'nucleate',
    );
    expect(bed.regime).toBe('convection');
    expect(bed.geometry).toBe('fluidized_bed');
    expect(bed.fluidMode).toBe('fluidized');
    expect(bed.dims.a).toBe(0.001);
  });

  it('returns convection on the same object geometry', () => {
    const nucleate = applyHtcRegime(
      {
        ...HTC_DEFAULTS.draft,
        transferSide: 'external',
        geometry: 'vertical_plate',
        dims: { b: 0.4 },
      },
      'nucleate',
    );
    const convection = applyHtcRegime(nucleate, 'convection');
    expect(convection.regime).toBe('convection');
    expect(convection.geometry).toBe('vertical_plate');
  });
});
