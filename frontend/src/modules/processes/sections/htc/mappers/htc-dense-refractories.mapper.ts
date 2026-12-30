import type { RefractoryProductSummary } from '../../../../materials/types/refractory-product-summary.type';
import { HTC_DENSE_SURFACE_MATERIALS } from '../constants/htc-dense-surface-materials.constants';

/** Keep bulk dense refractory walls. Lightweight brick, sand and fibre mats stay out of the HTC surface list. */
export function htcDenseRefractories(products: RefractoryProductSummary[]): RefractoryProductSummary[] {
  const allowed = new Set<string>(HTC_DENSE_SURFACE_MATERIALS.refractoryIds);
  return products.filter((item) => allowed.has(item.materialId));
}
