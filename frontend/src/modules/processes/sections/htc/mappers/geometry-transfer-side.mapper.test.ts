import { describe, expect, it } from 'vitest';
import { recordedResponse } from '../../../../../../tests/setup/recorded-response';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import { geometryTransferSide } from './geometry-transfer-side.mapper';
import { htcGeometryChoices } from './htc-geometry-choices.mapper';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';

const GEOMETRIES = recordedResponse<FlowGeometryInfo[]>('GET /thermodynamics/geometry/list');

describe('htc › transfer side', () => {
  it('classifies pipe as internal and plate as external when the fixture omits transferSide', () => {
    expect(geometryTransferSide('pipe_circular')).toBe('internal');
    expect(geometryTransferSide('vertical_plate')).toBe('external');
    expect(geometryTransferSide({ key: 'pipe_circular', description: '', requiredDims: ['a'], transferSide: 'internal' })).toBe('internal');
  });

  it('filters convection geometries by the selected transfer side', () => {
    const internal = htcGeometryChoices(GEOMETRIES, HTC_DEFAULTS.draft).map((item) => item.key);
    const external = htcGeometryChoices(GEOMETRIES, { ...HTC_DEFAULTS.draft, transferSide: 'external' }).map((item) => item.key);
    expect(internal).toContain('pipe_circular');
    expect(internal).not.toContain('vertical_plate');
    expect(external).toContain('vertical_plate');
    expect(external).not.toContain('pipe_circular');
    expect(internal).not.toContain('pool_boiling');
    expect(internal).not.toContain('corrugated_pipe');
    expect(external).not.toContain('rotating_disk');
  });
});
