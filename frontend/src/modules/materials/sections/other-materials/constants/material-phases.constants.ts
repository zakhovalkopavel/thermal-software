import type { MaterialPhase } from '../../../types/material-phase.type';

export const MATERIAL_PHASES: ReadonlyArray<{ value: MaterialPhase; label: string }> = [
  { value: 'gas', label: 'Gas' },
  { value: 'liquid', label: 'Liquid' },
  { value: 'solid', label: 'Solid' },
];
