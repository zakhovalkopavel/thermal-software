import { useQuery } from '@tanstack/react-query';
import { compoundPhaseApi } from '../api/compound-phase.api';
import { OTHER_MATERIALS_QUERY_KEYS } from '../constants/other-materials-query-keys.constants';
import type { OtherMaterialRequest } from '../types/other-material-request.type';

export function useCompoundPhaseProperties(request: OtherMaterialRequest | null) {
  return useQuery({
    queryKey: [...OTHER_MATERIALS_QUERY_KEYS.phaseProperties, request],
    queryFn: () => compoundPhaseApi.properties(request as OtherMaterialRequest),
    enabled: request !== null,
    staleTime: Infinity,
  });
}
