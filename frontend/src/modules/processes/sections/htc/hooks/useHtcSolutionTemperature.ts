import { useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { solutionsApi } from '../../../../materials/sections/solutions/api/solutions.api';
import { HTC_UI } from '../constants/htc-ui.constants';
import { applyHtcSolutionSpan } from '../mappers/apply-htc-solution-span.mapper';
import { htcLiquidStateError } from '../mappers/htc-liquid-state-error.mapper';
import type { HtcDraft } from '../types/htc-draft.type';
import type { HtcLiquidWindow } from '../types/htc-liquid-window.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';

/** After a solution is chosen, preset bath T when it sits outside the homogeneous window. */
export function useHtcSolutionTemperature(
  draft: HtcDraft,
  onDraft: (next: HtcDraft) => void,
  unit: HtcTemperatureUnit,
) {
  const enabled =
    draft.fluidMode === 'solution'
    && Boolean(draft.solutionSolute)
    && draft.solutionMassPercent != null;
  const P_Pa = draft.values.P_Pa ?? HTC_UI.defaultPressurePa;
  const massFraction = (draft.solutionMassPercent ?? 0) / HTC_UI.massPercentPerFraction;
  const spanQuery = useQuery({
    queryKey: ['processes', 'htc', 'solution-span', draft.solutionSolute, massFraction, P_Pa],
    queryFn: () =>
      solutionsApi.calculate({
        kind: 'single',
        solute: draft.solutionSolute,
        massFraction,
        temperatureK: HTC_UI.solutionBath_K,
        pressurePa: P_Pa,
      }),
    enabled,
    staleTime: 60_000,
  });
  const window: HtcLiquidWindow | null = useMemo(() => {
    if (!enabled || !spanQuery.data) return null;
    return {
      capable: spanQuery.data.liquidTmin_K != null && spanQuery.data.liquidTmax_K != null,
      Tmin_K: spanQuery.data.liquidTmin_K ?? null,
      Tmax_K: spanQuery.data.liquidTmax_K ?? null,
    };
  }, [enabled, spanQuery.data]);
  const appliedKey = useRef<string | null>(null);
  const applyKey = enabled ? `${draft.solutionSolute}|${draft.regime}` : null;

  useEffect(() => {
    if (draft.fluidMode !== 'solution') {
      appliedKey.current = null;
      return;
    }
    if (!window || !applyKey) return;
    if (appliedKey.current === applyKey) return;
    appliedKey.current = applyKey;
    const next = applyHtcSolutionSpan(draft, window, unit);
    if (next !== draft) onDraft(next);
  }, [applyKey, draft, onDraft, unit, window]);

  return {
    window,
    error: draft.fluidMode === 'solution' ? htcLiquidStateError(draft, window) : null,
  };
}
