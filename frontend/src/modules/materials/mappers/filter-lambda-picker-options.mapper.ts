import type { MaterialPickerOption } from '../types/material-picker-option.type';

/** Drop materials that advertise no thermal conductivity. Temperature windows are not filtered here. */
export function filterLambdaPickerOptions(options: MaterialPickerOption[]): MaterialPickerOption[] {
  return options.filter((option) => option.hasThermalConductivity !== false);
}
