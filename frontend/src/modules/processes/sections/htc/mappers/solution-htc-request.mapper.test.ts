import { describe, expect, it } from 'vitest';
import { recordedResponse } from '../../../../../../tests/setup/recorded-response';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import { toSolutionHtcRequest } from './solution-htc-request.mapper';

const GEOMETRIES = recordedResponse<FlowGeometryInfo[]>('GET /thermodynamics/geometry/list');
const plate = GEOMETRIES.find((item) => item.key === 'vertical_plate')!;

describe('htc › solution-htc-request', () => {
  it('does not send a Kobasko part on the HTC solution request', () => {
    const request = toSolutionHtcRequest(
      {
        ...HTC_DEFAULTS.draft,
        fluidMode: 'solution',
        geometry: 'vertical_plate',
        dims: { b: 0.1 },
        values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 293.15, T_surface_K: 313.15, w_m_s: 0 },
      },
      plate,
    );
    expect(request).not.toHaveProperty('part');
    expect(request).toMatchObject({ solute: 'NaCl', geometry: 'vertical_plate', T_surface_K: 313.15 });
  });

  it('sends compareAll when the solution form asks for every applicable correlation', () => {
    const request = toSolutionHtcRequest(
      {
        ...HTC_DEFAULTS.draft,
        fluidMode: 'solution',
        geometry: 'vertical_plate',
        dims: { b: 0.1 },
        values: { ...HTC_DEFAULTS.draft.values, T_fluid_K: 293.15, T_surface_K: 313.15, w_m_s: 0 },
        compareAll: true,
      },
      plate,
    );
    expect(request.compareAll).toBe(true);
  });
});
