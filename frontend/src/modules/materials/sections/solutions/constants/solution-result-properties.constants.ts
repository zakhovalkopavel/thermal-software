import type { SolutionPropertyResult } from '../types/solution-property-result.type';

export const SOLUTION_RESULT_PROPERTIES: ReadonlyArray<{
  key: keyof SolutionPropertyResult;
  label: string;
}> = [
  { key: 'waterActivity', label: 'Water activity a_w' },
  { key: 'meanIonicActivityCoefficient', label: 'Mean ionic activity γ±' },
  { key: 'boilingTemperature', label: 'Boiling temperature' },
  { key: 'freezeOutConcentration', label: 'Freeze-out mass fraction' },
  { key: 'saturationConcentration', label: 'Salt-saturation mass fraction' },
  { key: 'boilingSaturation', label: 'Boiling saturation' },
  { key: 'density', label: 'Density' },
  { key: 'viscosity', label: 'Viscosity' },
  { key: 'thermalConductivity', label: 'Thermal conductivity' },
  { key: 'heatCapacity', label: 'Heat capacity' },
  { key: 'surfaceTension', label: 'Surface tension' },
];
