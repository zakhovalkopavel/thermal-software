import { describe, expect, it } from 'vitest';
import { recordedResponse } from '../../../../../../tests/setup/recorded-response';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import { htcGeometryChoices } from './htc-geometry-choices.mapper';

const GEOMETRIES = recordedResponse<FlowGeometryInfo[]>('GET /thermodynamics/geometry/list');

describe('htc › geometry-choices', () => {
  it('keeps fluidized_bed off the convection geometry list', () => {
    const keys = htcGeometryChoices(GEOMETRIES, HTC_DEFAULTS.draft).map((item) => item.key);
    expect(keys).not.toContain('fluidized_bed');
    expect(keys).toContain('pipe_circular');
    expect(keys).not.toContain('flow_boiling_in_tube');
    expect(keys).not.toContain('mixed_pipe_vertical');
    expect(keys).not.toContain('corrugated_pipe');
    expect(keys).not.toContain('ribbed_channel');
    expect(keys).toContain('helical_coil');
    expect(keys).toContain('duct_triangular_scalene');
  });

  it('offers only fluidized_bed on the fluidized-bed tab', () => {
    const keys = htcGeometryChoices(GEOMETRIES, {
      ...HTC_DEFAULTS.draft,
      fluidMode: 'fluidized',
      geometry: 'fluidized_bed',
      transferSide: 'internal',
    }).map((item) => item.key);
    expect(keys).toEqual(['fluidized_bed']);
  });

  it('keeps object shapes when nucleate boiling is selected', () => {
    const keys = htcGeometryChoices(GEOMETRIES, {
      ...HTC_DEFAULTS.draft,
      fluidMode: 'liquid',
      regime: 'nucleate',
      transferSide: 'external',
      geometry: 'vertical_plate',
    }).map((item) => item.key);
    expect(keys).toContain('vertical_plate');
    expect(keys).toContain('horizontal_cylinder');
    expect(keys).toContain('sphere_natural');
    expect(keys).not.toContain('sphere_forced');
    expect(keys).not.toContain('cylinder_crossflow');
    expect(keys).not.toContain('mixed_plate_vertical');
    expect(keys).not.toContain('pool_boiling');
    expect(keys).not.toContain('film_boiling_horizontal_cylinder');
    expect(keys).not.toContain('condensation_vertical_plate');
    expect(keys).not.toContain('cone_crossflow');
    expect(keys).not.toContain('elliptical_cylinder');
    expect(keys).not.toContain('rotating_disk');
    expect(keys).not.toContain('rotating_cylinder');
  });
});
