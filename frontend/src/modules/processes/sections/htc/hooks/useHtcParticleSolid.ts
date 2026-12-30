import { useCompoundSolidBounds } from '../../../../materials/hooks/useCompoundSolidBounds';
import { htcParticleSolidError } from '../mappers/htc-particle-solid-error.mapper';
import type { HtcDraft } from '../types/htc-draft.type';

/** Solid window of the selected fluidized-bed particle, plus a form error when T is outside it. */
export function useHtcParticleSolid(draft: HtcDraft) {
  const particleId = draft.fluidMode === 'fluidized' ? draft.particleCompound?.id ?? null : null;
  const bounds = useCompoundSolidBounds(particleId, Boolean(particleId));
  const window = bounds.data && bounds.data.id === particleId ? bounds.data : undefined;
  return {
    bounds: window,
    error: htcParticleSolidError(draft, window),
  };
}
