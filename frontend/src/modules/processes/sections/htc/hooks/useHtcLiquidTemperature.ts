import { useEffect, useMemo, useRef } from 'react';
import { useCompoundLiquidBounds } from '../../../../materials/hooks/useCompoundLiquidBounds';
import { HTC_UI } from '../constants/htc-ui.constants';
import { applyHtcLiquidBounds } from '../mappers/apply-htc-liquid-bounds.mapper';
import { htcLiquidStateError } from '../mappers/htc-liquid-state-error.mapper';
import { htcUsesLiquid } from '../mappers/htc-uses-liquid.mapper';
import type { HtcDraft } from '../types/htc-draft.type';
import type { HtcLiquidWindow } from '../types/htc-liquid-window.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';

/** After a liquid or regime is chosen, preset T when it is outside that liquid window. */
export function useHtcLiquidTemperature(
  draft: HtcDraft,
  onDraft: (next: HtcDraft) => void,
  unit: HtcTemperatureUnit,
) {
  const liquidMode = htcUsesLiquid(draft);
  const liquidId = liquidMode ? draft.liquidCompound?.id ?? null : null;
  const P_Pa = draft.values.P_Pa ?? HTC_UI.defaultPressurePa;
  const bounds = useCompoundLiquidBounds(liquidId, P_Pa, liquidMode);
  const appliedKey = useRef<string | null>(null);
  const applyKey = liquidId ? `${liquidId}|${draft.regime}` : null;
  const window: HtcLiquidWindow | null = useMemo(() => {
    if (!bounds.data || bounds.isPlaceholderData || bounds.data.id !== liquidId) return null;
    return bounds.data;
  }, [bounds.data, bounds.isPlaceholderData, liquidId]);

  useEffect(() => {
    if (!liquidMode || !liquidId) {
      appliedKey.current = null;
      return;
    }
    if (!window || !applyKey) return;
    if (appliedKey.current === applyKey) return;
    appliedKey.current = applyKey;
    const next = applyHtcLiquidBounds(draft, window, unit);
    if (next !== draft) onDraft(next);
  }, [applyKey, draft, liquidId, liquidMode, onDraft, unit, window]);

  const condensation = draft.regime === 'condensation';
  return {
    window,
    error: liquidMode && !condensation ? htcLiquidStateError(draft, window) : null,
  };
}
