import type { CompoundSelection } from '../../../types/compound-selection.type';
import type { MaterialPhase } from '../../../types/material-phase.type';
import type { TemperatureSweep } from '../../../types/temperature-sweep.type';
import type { MaterialPhases } from './material-phases.type';

export type OtherMaterialFormProps = {
  selection: CompoundSelection | null;
  onSelectionChange: (selection: CompoundSelection | null) => void;
  sweep: TemperatureSweep;
  onSweepChange: (sweep: TemperatureSweep) => void;
  pressure_Pa: number | null;
  onPressureChange: (pressure_Pa: number | null) => void;
  phase: MaterialPhase;
  onPhaseChange: (phase: MaterialPhase) => void;
  phases: MaterialPhases;
  onCalculate: () => void;
  loading: boolean;
  formError: string | null;
};
