import type { MaterialPhase } from '../../../types/material-phase.type';
import type { PhasePropertyRow } from './phase-property-row.type';

export type CompoundPhaseProperties = {
  id: string;
  phase: MaterialPhase;
  P_Pa: number;
  rows: PhasePropertyRow[];
};
