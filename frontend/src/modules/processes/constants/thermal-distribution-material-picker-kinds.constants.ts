import type { MaterialPickerKind } from '../../materials';

/** Steels/alloys first, then pure metals, then other solids (all must support a = λ/(ρ·Cp)). */
export const THERMAL_DISTRIBUTION_MATERIAL_PICKER_KINDS: MaterialPickerKind[] = [
  'metal',
  'pure-metal',
  'other-solid',
];
