import { useEffect, useRef } from 'react';
import { useCompoundLiquidBounds } from '../../../../materials/hooks/useCompoundLiquidBounds';
import { CONDENSATION_GEOMETRIES } from '../constants/condensation-geometries.constants';
import { HTC_UI } from '../constants/htc-ui.constants';
import { applyHtcLiquidBounds } from '../mappers/apply-htc-liquid-bounds.mapper';
import { htcLiquidStateError } from '../mappers/htc-liquid-state-error.mapper';
import type { HtcDraft } from '../types/htc-draft.type';
import type { HtcLiquidWindow } from '../types/htc-liquid-window.type';

/** After a liquid or regime is chosen, preset T when it is outside that liquid window. */
export function useHtcLiquidTemperature(draft: HtcDraft, onDraft: (next: HtcDraft) => void) {
  const liquidId = draft.fluidMode === 'liquid' ? draft.liquidCompound?.id ?? null : null;
  const P_Pa = draft.values.P_Pa ?? HTC_UI.defaultPressurePa;
  const bounds = useCompoundLiquidBounds(liquidId, P_Pa, draft.fluidMode === 'liquid');
  const appliedKey = useRef<string | null>(null);
  const applyKey = liquidId ? `${liquidId}|${draft.regime}` : null;
  const window: HtcLiquidWindow | null =
    bounds.data && !bounds.isPlaceholderData && bounds.data.id === liquidId ? bounds.data : null;

  useEffect(() => {
    if (draft.fluidMode !== 'liquid' || !liquidId) {
      appliedKey.current = null;
      return;
    }
    if (!window || !applyKey) return;
    if (appliedKey.current === applyKey) return;
    appliedKey.current = applyKey;
    const next = applyHtcLiquidBounds(draft, window);
    if (next !== draft) onDraft(next);
  }, [applyKey, draft, liquidId, onDraft, window]);

  const condensation = (CONDENSATION_GEOMETRIES as readonly string[]).includes(draft.geometry);
  return {
    window,
    error: draft.fluidMode === 'liquid' && !condensation ? htcLiquidStateError(draft, window) : null,
  };
}
