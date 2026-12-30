import type { MaterialPhase } from '../../../types/material-phase.type';

/** Keeps the chosen state while it has data; otherwise the first state that can be calculated. */
export function pickPhase(
  current: MaterialPhase,
  { calculable, selectable }: { calculable: MaterialPhase[]; selectable: MaterialPhase[] },
): MaterialPhase {
  if (selectable.includes(current)) return current;
  return calculable[0] ?? selectable[0] ?? current;
}
