import { useMemo } from 'react';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { HTC_UI } from '../constants/htc-ui.constants';
import { toDimensionlessInput } from '../mappers/dimensionless-request.mapper';
import { toSolutionHtcRequest } from '../mappers/solution-htc-request.mapper';
import type { DimensionlessInput } from '../types/dimensionless-input.type';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import type { HtcDraft } from '../types/htc-draft.type';
import type { SolutionHtcRequest } from '../types/solution-htc-request.type';
import { useDimensionless } from './useDimensionless';
import { useSolutionHtc } from './useSolutionHtc';

type HintRequest =
  | { kind: 'none' }
  | { kind: 'fluid'; input: DimensionlessInput }
  | { kind: 'solution'; input: SolutionHtcRequest };

/** Predict the HTC regime from the current form without writing a result pack. */
export function useHtcRegimeHint(
  draft: HtcDraft,
  geometry: FlowGeometryInfo | undefined,
  enabled: boolean,
) {
  const mapped = useMemo(() => mapHintInput(draft, geometry, enabled), [draft, geometry, enabled]);
  const debouncedKey = useDebouncedValue(JSON.stringify(mapped), HTC_UI.regimeHintDebounce_ms);
  const request = useMemo(() => JSON.parse(debouncedKey) as HintRequest, [debouncedKey]);
  const fluid = useDimensionless(request.kind === 'fluid' ? request.input : null);
  const solution = useSolutionHtc(request.kind === 'solution' ? request.input : null);
  return draft.fluidMode === 'solution' ? solution.data?.regimeHint : fluid.data?.regimeHint;
}

function mapHintInput(
  draft: HtcDraft,
  geometry: FlowGeometryInfo | undefined,
  enabled: boolean,
): HintRequest {
  // A fluidized bed has one regime, and its velocity is unknown until its limits are.
  if (!enabled || !geometry || draft.fluidMode === 'fluidized' || draft.values.T_surface_K === null) return { kind: 'none' };
  try {
    if (draft.fluidMode === 'solution') {
      return { kind: 'solution', input: toSolutionHtcRequest(draft, geometry) };
    }
    return { kind: 'fluid', input: { ...toDimensionlessInput(draft, geometry), compareAll: false, compareKeys: undefined } };
  } catch {
    return { kind: 'none' };
  }
}
