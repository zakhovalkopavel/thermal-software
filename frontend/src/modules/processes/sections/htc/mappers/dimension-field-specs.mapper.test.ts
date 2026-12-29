import { describe, expect, it } from 'vitest';
import { recordedResponse } from '../../../../../../tests/setup/recorded-response';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import { toDimensionFieldSpecs } from './dimension-field-specs.mapper';

const GEOMETRIES = recordedResponse<FlowGeometryInfo[]>('GET /thermodynamics/geometry/list');

describe('htc › dimension-field-specs', () => {
  it('builds required fields first, then optional ones marked as optional', () => {
    const annulus = GEOMETRIES.find((geometry) => geometry.key === 'pipe_annulus')!;
    expect(toDimensionFieldSpecs(annulus)).toMatchInlineSnapshot(`
      [
        {
          "helperText": undefined,
          "key": "a",
          "label": "a  Inner diameter",
          "max": undefined,
          "min": 0,
          "required": true,
          "unit": "m",
        },
        {
          "helperText": undefined,
          "key": "b",
          "label": "b  Outer diameter",
          "max": undefined,
          "min": 0,
          "required": true,
          "unit": "m",
        },
        {
          "helperText": "Optional",
          "key": "L",
          "label": "L  Length",
          "max": undefined,
          "min": 0,
          "required": false,
          "unit": "m",
        },
      ]
    `);
  });

  it('labels an unknown dimension with its key', () => {
    expect(toDimensionFieldSpecs({ key: 'new', description: '', requiredDims: ['zeta'] })).toEqual([
      { key: 'zeta', label: 'zeta', unit: undefined, min: undefined, max: undefined, helperText: undefined, required: true },
    ]);
  });
});
