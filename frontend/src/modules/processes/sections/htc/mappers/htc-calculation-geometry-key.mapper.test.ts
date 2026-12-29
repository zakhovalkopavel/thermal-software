import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { htcCalculationGeometryKey, htcCorrelationGeometryKey } from './htc-calculation-geometry-key.mapper';

describe('htc › calculation-geometry-key', () => {
  it('maps nucleate boiling onto pool boiling', () => {
    expect(
      htcCalculationGeometryKey({
        ...HTC_DEFAULTS.draft,
        fluidMode: 'liquid',
        regime: 'nucleate',
        geometry: 'vertical_plate',
        transferSide: 'external',
      }),
    ).toBe('pool_boiling');
  });

  it('maps a horizontal cylinder in film boiling onto the film cylinder', () => {
    expect(
      htcCalculationGeometryKey({
        ...HTC_DEFAULTS.draft,
        fluidMode: 'liquid',
        regime: 'film',
        geometry: 'horizontal_cylinder',
        transferSide: 'external',
      }),
    ).toBe('film_boiling_horizontal_cylinder');
  });

  it('maps an internal pipe in condensation onto in-tube condensation', () => {
    expect(
      htcCalculationGeometryKey({
        ...HTC_DEFAULTS.draft,
        fluidMode: 'liquid',
        regime: 'condensation',
        geometry: 'pipe_circular',
      }),
    ).toBe('condensation_in_tube');
  });

  it('keeps a convection object geometry', () => {
    expect(htcCalculationGeometryKey(HTC_DEFAULTS.draft)).toBe('pipe_circular');
  });

  it('lists mixed-pipe correlations when a circular pipe has flow', () => {
    expect(htcCorrelationGeometryKey(HTC_DEFAULTS.draft)).toBe('mixed_pipe_vertical');
  });

  it('lists Churchill–Chu correlations for a still vertical plate', () => {
    expect(
      htcCorrelationGeometryKey({
        ...HTC_DEFAULTS.draft,
        geometry: 'vertical_plate',
        transferSide: 'external',
        values: { ...HTC_DEFAULTS.draft.values, w_m_s: 0 },
      }),
    ).toBe('vertical_plate');
  });
});
