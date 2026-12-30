import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { htcConvectionGeometryKey } from './htc-convection-geometry-key.mapper';

describe('htc › convection-geometry-key', () => {
  it('keeps a vertical plate natural at zero velocity', () => {
    expect(
      htcConvectionGeometryKey({
        ...HTC_DEFAULTS.draft,
        geometry: 'vertical_plate',
        values: { ...HTC_DEFAULTS.draft.values, w_m_s: 0 },
      }),
    ).toBe('vertical_plate');
  });

  it('uses mixed plate convection when the plate has flow and a temperature difference', () => {
    expect(
      htcConvectionGeometryKey({
        ...HTC_DEFAULTS.draft,
        geometry: 'vertical_plate',
        values: { ...HTC_DEFAULTS.draft.values, w_m_s: 2, T_surface_K: 330, T_fluid_K: 300 },
      }),
    ).toBe('mixed_plate_vertical');
  });

  it('uses mixed plate convection when a vertical cylinder has flow and a temperature difference', () => {
    expect(
      htcConvectionGeometryKey({
        ...HTC_DEFAULTS.draft,
        geometry: 'vertical_cylinder',
        values: { ...HTC_DEFAULTS.draft.values, w_m_s: 0 },
      }),
    ).toBe('vertical_cylinder');
    expect(
      htcConvectionGeometryKey({
        ...HTC_DEFAULTS.draft,
        geometry: 'vertical_cylinder',
        values: { ...HTC_DEFAULTS.draft.values, w_m_s: 2, T_surface_K: 330, T_fluid_K: 300 },
      }),
    ).toBe('mixed_plate_vertical');
  });

  it('uses a flat plate when a horizontal or inclined plate has flow', () => {
    expect(
      htcConvectionGeometryKey({
        ...HTC_DEFAULTS.draft,
        geometry: 'horizontal_plate_hot_up',
        values: { ...HTC_DEFAULTS.draft.values, w_m_s: 0 },
      }),
    ).toBe('horizontal_plate_hot_up');
    expect(
      htcConvectionGeometryKey({
        ...HTC_DEFAULTS.draft,
        geometry: 'inclined_plate',
        values: { ...HTC_DEFAULTS.draft.values, w_m_s: 3 },
      }),
    ).toBe('flat_plate');
  });

  it('uses a sphere forced key only when the sphere has flow', () => {
    expect(
      htcConvectionGeometryKey({
        ...HTC_DEFAULTS.draft,
        geometry: 'sphere_natural',
        values: { ...HTC_DEFAULTS.draft.values, w_m_s: 0 },
      }),
    ).toBe('sphere_natural');
    expect(
      htcConvectionGeometryKey({
        ...HTC_DEFAULTS.draft,
        geometry: 'sphere_natural',
        values: { ...HTC_DEFAULTS.draft.values, w_m_s: 4 },
      }),
    ).toBe('sphere_forced');
  });
});
