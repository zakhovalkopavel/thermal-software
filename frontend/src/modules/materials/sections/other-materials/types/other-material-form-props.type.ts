import type { CompoundSelection } from '../../../types/compound-selection.type';
import type { MaterialPhase } from '../../../types/material-phase.type';
import type { TemperatureSweep } from '../../../types/temperature-sweep.type';

export type OtherMaterialFormProps = {
  selection: CompoundSelection | null;
  onSelectionChange: (selection: CompoundSelection | null) => void;
  sweep: TemperatureSweep;
  onSweepChange: (sweep: TemperatureSweep) => void;
  pressure_atm: number | null;
  onPressureChange: (pressure_atm: number | null) => void;
  phase: MaterialPhase;
  onPhaseChange: (phase: MaterialPhase) => void;
  gasCapable: boolean;
  liquidCapable: boolean;
  solidCapable: boolean;
  /** True once gas-, liquid- and solid-bounds have settled for the current compound. */
  boundsChecked: boolean;
  boundsHint: string | null;
  onCalculate: () => void;
  loading: boolean;
  formError: string | null;
};
