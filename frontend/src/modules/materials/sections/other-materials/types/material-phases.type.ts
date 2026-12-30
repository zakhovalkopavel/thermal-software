import type { MaterialPhase } from '../../../types/material-phase.type';
import type { CompoundPhaseConstants } from './compound-phase-constants.type';
import type { PhaseBounds } from './phase-bounds.type';

export type MaterialPhases = {
  constants: CompoundPhaseConstants | undefined;
  bounds: Record<MaterialPhase, PhaseBounds | undefined>;
  /** States with at least one equation. */
  calculable: MaterialPhase[];
  /** States with an equation or a constant of their own. */
  selectable: MaterialPhase[];
  /** True once the data of all states have been requested for the current compound. */
  checked: boolean;
  loading: boolean;
};
