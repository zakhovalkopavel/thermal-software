import type { SolutionSaltRow } from './solution-salt-row.type';
import type { SolutionSaltSummary } from './solution-salt-summary.type';
import type { SolutionTemperatureUnit } from './solution-temperature-unit.type';

export type SolutionConditionsFormProps = {
  salts: SolutionSaltSummary[];
  rows: SolutionSaltRow[];
  onRowsChange: (rows: SolutionSaltRow[]) => void;
  temperature: number | null;
  onTemperatureChange: (value: number | null) => void;
  temperatureUnit: SolutionTemperatureUnit;
  onTemperatureUnitChange: (unit: SolutionTemperatureUnit) => void;
  pressure_atm: number | null;
  onPressureChange: (value: number | null) => void;
  onCalculate: () => void;
  loading: boolean;
  formError: string | null;
};
