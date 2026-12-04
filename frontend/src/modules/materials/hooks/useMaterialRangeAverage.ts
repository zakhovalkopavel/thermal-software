import { useQuery } from '@tanstack/react-query';
import { metalsCatalogApi } from '../api/metals-catalog.api';
import { refractoryProductsApi } from '../api/refractory-products.api';
import { MATERIALS_QUERY_KEYS } from '../constants/materials-query-keys.constants';
import { solidPropertiesApi } from '../sections/other-materials/api/solid-properties.api';
import type { MaterialPickerSelection } from '../types/material-picker-selection.type';
import type { MaterialRangeAverage } from '../types/material-range-average.type';

function isSolidKind(kind: MaterialPickerSelection['kind']): boolean {
  return kind === 'pure-metal' || kind === 'other-solid';
}

/** Average λ (and optional a) over [T0_K, T1_K] for metal / solid / refractory. */
export function useMaterialRangeAverage(
  selection: MaterialPickerSelection | null,
  T0_K: number | null,
  T1_K: number | null,
) {
  const supported =
    selection !== null
    && (selection.kind === 'metal' || selection.kind === 'refractory' || isSolidKind(selection.kind));
  const ready = supported && T0_K !== null && T1_K !== null && T0_K > 0 && T1_K > 0;

  const queryKey = (() => {
    if (!selection || T0_K === null || T1_K === null) return ['materials', 'range-average', 'idle'] as const;
    if (selection.kind === 'metal') {
      return MATERIALS_QUERY_KEYS.metalRangeAverage(selection.materialId, T0_K, T1_K);
    }
    if (selection.kind === 'refractory') {
      return MATERIALS_QUERY_KEYS.refractoryRangeAverage(selection.materialId, T0_K, T1_K);
    }
    return MATERIALS_QUERY_KEYS.solidRangeAverage(selection.materialId, T0_K, T1_K);
  })();

  return useQuery({
    queryKey,
    queryFn: (): Promise<MaterialRangeAverage> => {
      const material = (selection as MaterialPickerSelection).materialId;
      const lo = T0_K as number;
      const hi = T1_K as number;
      if (selection?.kind === 'metal') {
        return metalsCatalogApi.rangeAverage({ material, T0_K: lo, T1_K: hi });
      }
      if (selection?.kind === 'refractory') {
        return refractoryProductsApi.rangeAverage({ material, T0_K: lo, T1_K: hi });
      }
      return solidPropertiesApi.rangeAverage({ compoundId: material, T0_K: lo, T1_K: hi });
    },
    enabled: ready,
    staleTime: Infinity,
    retry: false,
  });
}
