import { useCompoundSolidBounds } from '../../../../materials/hooks/useCompoundSolidBounds';
import { useCopperAlloyList } from '../../../../materials/hooks/useCopperAlloyList';
import { useSolidConductors } from '../../../../materials/hooks/useSolidConductors';
import { htcSurfaceSolidError } from '../mappers/htc-surface-solid-error.mapper';
import type { HtcDraft } from '../types/htc-draft.type';

/** Melting or solidus of the selected surface, plus a form error when \(T_s\) reaches it. */
export function useHtcSurfaceSolid(draft: HtcDraft) {
  const solids = useSolidConductors();
  const copperAlloys = useCopperAlloyList();
  const metalId = draft.surfaceMaterialKind === 'metal' ? draft.surfaceMaterial : '';
  const copper = (copperAlloys.data ?? []).find((item) => item.materialId === metalId);
  const pure = (solids.data ?? []).some((item) => item.compoundId === metalId);
  const bounds = useCompoundSolidBounds(pure ? metalId : null, pure);
  const meltingPoint_K = copper?.meltingPoint_K
    ?? (bounds.data && bounds.data.id === metalId
      ? (bounds.data.meltingPoint_K ?? bounds.data.Tmax_K)
      : null);
  return {
    meltingPoint_K,
    error: htcSurfaceSolidError(meltingPoint_K, draft.values.T_surface_K),
  };
}
