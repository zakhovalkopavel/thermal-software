import type { SolutionSaltRow } from './solution-salt-row.type';
import type { SolutionSaltSummary } from './solution-salt-summary.type';

export type SolutionConditionsFormProps = {
  salts: SolutionSaltSummary[];
  rows: SolutionSaltRow[];
  onRowsChange: (rows: SolutionSaltRow[]) => void;
  temperature_C: number | null;
  onTemperatureChange: (value: number | null) => void;
  pressure_atm: number | null;
  onPressureChange: (value: number | null) => void;
  onCalculate: () => void;
  loading: boolean;
  formError: string | null;
};
