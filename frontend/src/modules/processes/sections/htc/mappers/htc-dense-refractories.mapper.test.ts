import { describe, expect, it } from 'vitest';
import { recordedResponse } from '../../../../../../tests/setup/recorded-response';
import type { RefractoryProductSummary } from '../../../../materials/types/refractory-product-summary.type';
import { htcDenseRefractories } from './htc-dense-refractories.mapper';

const PRODUCTS = recordedResponse<RefractoryProductSummary[]>('GET /refractory/refractories');

describe('htc › dense surface refractories', () => {
  it('keeps bulk dense walls and drops lightweight brick, sand and fibre', () => {
    const ids = htcDenseRefractories(PRODUCTS).map((item) => item.materialId);
    expect(ids).toEqual(['chamotte_solid', 'mullite_2300', 'quartz_2000', 'alumina_2500', 'silicon_carbide']);
    expect(ids).not.toContain('chamotte_1300');
    expect(ids).not.toContain('quartz_sand_1');
    expect(ids).not.toContain('alumina_sand_1');
    expect(ids).not.toContain('basalt_fiber_mat');
  });
});
