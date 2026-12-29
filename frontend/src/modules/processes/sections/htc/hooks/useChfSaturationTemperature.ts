import { useEffect, useRef } from 'react';
import { useCompoundLiquidBounds } from '../../../../materials/hooks/useCompoundLiquidBounds';
import { HTC_UI } from '../constants/htc-ui.constants';

/** Writes the pressure boiling point, rounded to 1 K, into T_sat when the CHF liquid or pressure changes. */
export function useChfSaturationTemperature(
  compoundId: string | null,
  P_Pa: number | null,
  onTsat: (T_sat_K: number) => void,
) {
  const pressure = P_Pa ?? HTC_UI.defaultPressurePa;
  const bounds = useCompoundLiquidBounds(compoundId, pressure, Boolean(compoundId));
  const appliedKey = useRef<string | null>(null);
  const applyKey = compoundId ? `${compoundId}|${pressure}` : null;

  useEffect(() => {
    if (!compoundId || !applyKey) {
      appliedKey.current = null;
      return;
    }
    if (!bounds.data || bounds.isPlaceholderData || bounds.data.id !== compoundId) return;
    if (appliedKey.current === applyKey) return;
    appliedKey.current = applyKey;
    if (bounds.data.boilingPoint_K != null && bounds.data.boilingPoint_K > 0) {
      onTsat(Math.round(bounds.data.boilingPoint_K));
    }
  }, [applyKey, bounds.data, bounds.isPlaceholderData, compoundId, onTsat]);
}
