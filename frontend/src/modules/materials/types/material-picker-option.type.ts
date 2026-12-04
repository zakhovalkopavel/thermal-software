import type { MaterialPickerKind } from './material-picker-kind.type';
import type { TemperatureRange } from './temperature-range.type';

export type MaterialPickerOption = {
  kind: MaterialPickerKind;
  id: string;
  label: string;
  groupLabel: string;
  description?: string;
  /** λ validity [K]; omit when unknown / unrestricted (e.g. refractory polys). */
  lambdaRange_K?: TemperatureRange;
  /** False when the catalogue entry has no thermal conductivity. */
  hasThermalConductivity?: boolean;
  /** True when λ, ρ, and Cp are available so a = λ/(ρ·Cp) can be computed. */
  canComputeDiffusivity?: boolean;
};
