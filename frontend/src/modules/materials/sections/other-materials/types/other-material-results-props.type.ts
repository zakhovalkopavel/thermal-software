import type { MaterialPhase } from '../../../types/material-phase.type';
import type { PhasePropertyRow } from './phase-property-row.type';

export type OtherMaterialResultsProps = {
  name: string;
  phase: MaterialPhase;
  rows: PhasePropertyRow[];
};
