import { useQuery } from '@tanstack/react-query';
import { useCompoundGasBounds } from '../../../hooks/useCompoundGasBounds';
import { useCompoundLiquidBounds } from '../../../hooks/useCompoundLiquidBounds';
import { useCompoundSolidBounds } from '../../../hooks/useCompoundSolidBounds';
import { compoundPhaseApi } from '../api/compound-phase.api';
import { MATERIAL_PHASES } from '../constants/material-phases.constants';
import { OTHER_MATERIALS_QUERY_KEYS } from '../constants/other-materials-query-keys.constants';
import type { MaterialPhases } from '../types/material-phases.type';

/** What is published for each state of a compound at P: constants, temperature window, availability. */
export function useMaterialPhases(compoundId: string | null, P_Pa: number): MaterialPhases {
  const gas = useCompoundGasBounds(compoundId, P_Pa);
  const liquid = useCompoundLiquidBounds(compoundId, P_Pa);
  const solid = useCompoundSolidBounds(compoundId);
  const constants = useQuery({
    queryKey: [...OTHER_MATERIALS_QUERY_KEYS.phaseConstants, compoundId],
    queryFn: () => compoundPhaseApi.constants(compoundId as string),
    enabled: Boolean(compoundId),
    staleTime: Infinity,
  });
  const queries = [gas, liquid, solid, constants];
  // Bounds keep the previous data while loading; data of another compound must not be used.
  const own = <T extends { id: string }>(data: T | undefined) => (data?.id === compoundId ? data : undefined);
  const bounds = { gas: own(gas.data), liquid: own(liquid.data), solid: own(solid.data) };
  const published = own(constants.data);

  const phases = MATERIAL_PHASES.map(({ value }) => value);
  const calculable = phases.filter((phase) => bounds[phase]?.capable);
  return {
    constants: published,
    bounds,
    calculable,
    selectable: phases.filter(
      (phase) => calculable.includes(phase) || Object.keys(published?.[phase] ?? {}).length > 0,
    ),
    checked: Boolean(compoundId) && queries.every((query) => query.isFetched && !query.isPlaceholderData),
    loading: queries.some((query) => query.isFetching),
  };
}
