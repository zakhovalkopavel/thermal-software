import { describe, expect, it } from 'vitest';
import { recordedResponse } from '../../../../../../tests/setup/recorded-response';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import { fluidizedBedLimitsRequest } from './fluidized-bed-limits-request.mapper';
import { switchHtcFluidMode } from './switch-htc-fluid-mode.mapper';

const BED = recordedResponse<FlowGeometryInfo[]>('GET /thermodynamics/geometry/list')
  .find((item) => item.key === 'fluidized_bed')!;
const DRAFT = switchHtcFluidMode(HTC_DEFAULTS.draft, 'fluidized');

describe('htc › fluidized-bed-limits-request', () => {
  it('sends the inputs that set the limits and leaves the velocity out', () => {
    const input = fluidizedBedLimitsRequest(DRAFT, BED);
    expect(input).toMatchObject({ geometry: 'fluidized_bed', fluid: 'air', dimensions: { a: 0.001 } });
    expect(input).not.toHaveProperty('w_m_s');
    const faster = { ...DRAFT, values: { ...DRAFT.values, w_m_s: 3 } };
    expect(fluidizedBedLimitsRequest(faster, BED)).toEqual(input);
  });

  it('waits for the particle diameter and the fluidized-bed tab', () => {
    expect(fluidizedBedLimitsRequest({ ...DRAFT, dims: { a: null } }, BED)).toBeNull();
    expect(fluidizedBedLimitsRequest(HTC_DEFAULTS.draft, BED)).toBeNull();
    expect(fluidizedBedLimitsRequest(DRAFT, undefined)).toBeNull();
  });
});
