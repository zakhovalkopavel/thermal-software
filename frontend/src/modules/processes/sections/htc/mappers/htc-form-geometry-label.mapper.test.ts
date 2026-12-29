import { describe, expect, it } from 'vitest';
import { htcFormGeometryLabel } from './htc-form-geometry-label.mapper';

describe('htc › form-geometry-label', () => {
  it('names a vertical plate without a convection regime', () => {
    expect(
      htcFormGeometryLabel({
        key: 'vertical_plate',
        description: 'Vertical plate (natural convection)',
        requiredDims: ['b'],
      }),
    ).toBe('Vertical plate');
  });
});
