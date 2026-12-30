import { describe, expect, it } from 'vitest';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import { htcObjectGeometry } from './htc-object-geometry.mapper';

describe('htc › object-geometry', () => {
  it('restores a vertical plate from leftover pool-boiling geometry', () => {
    expect(
      htcObjectGeometry({
        ...HTC_DEFAULTS.draft,
        geometry: 'pool_boiling',
        transferSide: 'external',
        dims: {},
      }),
    ).toEqual({ geometry: 'vertical_plate', dims: { b: 0.1 } });
  });

  it('keeps a pipe object geometry', () => {
    expect(htcObjectGeometry(HTC_DEFAULTS.draft)).toEqual({
      geometry: 'pipe_circular',
      dims: { a: 0.05 },
    });
  });

  it('restores a circular pipe from leftover flow-boiling geometry', () => {
    expect(
      htcObjectGeometry({
        ...HTC_DEFAULTS.draft,
        geometry: 'flow_boiling_in_tube',
        dims: { a: 0.02 },
      }),
    ).toEqual({ geometry: 'pipe_circular', dims: { a: 0.02 } });
  });

  it('restores a sphere form from the forced-flow alias', () => {
    expect(
      htcObjectGeometry({
        ...HTC_DEFAULTS.draft,
        geometry: 'sphere_forced',
        transferSide: 'external',
        dims: { a: 0.02 },
      }),
    ).toEqual({ geometry: 'sphere_natural', dims: { a: 0.02 } });
  });

  it('restores a circular pipe from a form hidden for revision', () => {
    expect(
      htcObjectGeometry({
        ...HTC_DEFAULTS.draft,
        geometry: 'corrugated_pipe',
        dims: { a: 0.05 },
      }),
    ).toEqual({ geometry: 'pipe_circular', dims: { a: 0.05 } });
  });

  it('restores a vertical plate from a hidden external form', () => {
    expect(
      htcObjectGeometry({
        ...HTC_DEFAULTS.draft,
        geometry: 'cone_crossflow',
        transferSide: 'external',
        dims: { a: 0.05 },
      }),
    ).toEqual({ geometry: 'vertical_plate', dims: { a: 0.05, b: 0.1 } });
  });
});
