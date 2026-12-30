import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { PROCESSES_QUERY_KEYS } from '../../../constants/processes-query-keys.constants';
import { htcApi } from '../api/htc.api';
import { HTC_UI } from '../constants/htc-ui.constants';
import { fluidizedBedLimitsRequest } from '../mappers/fluidized-bed-limits-request.mapper';
import type { DimensionlessInput } from '../types/dimensionless-input.type';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import type { HtcDraft } from '../types/htc-draft.type';

/** U_mf, U_t and the velocity of the highest h for the current form, before Calculate. */
export function useFluidizedBedLimits(draft: HtcDraft, geometry: FlowGeometryInfo | undefined) {
  const currentKey = JSON.stringify(fluidizedBedLimitsRequest(draft, geometry));
  const debouncedKey = useDebouncedValue(currentKey, HTC_UI.regimeHintDebounce_ms);
  const input = useMemo(() => JSON.parse(debouncedKey) as DimensionlessInput | null, [debouncedKey]);
  const query = useQuery({
    queryKey: PROCESSES_QUERY_KEYS.calculation('fluidized-bed-limits', input),
    queryFn: () => htcApi.fluidizedBedLimits(input as DimensionlessInput),
    enabled: input !== null,
    staleTime: Infinity,
    retry: false,
  });
  const current = input !== null && debouncedKey === currentKey;
  return {
    limits: current ? query.data : undefined,
    error: current ? query.error : null,
    pending: currentKey !== 'null' && (!current || query.isLoading),
  };
}
