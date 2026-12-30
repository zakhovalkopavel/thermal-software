import type { QuantityUnits } from '@/shared/units';
import { PHASE_CONSTANTS } from '../constants/phase-constants.constants';
import type { CompoundPhaseConstants } from '../types/compound-phase-constants.type';
import type { PhaseConstantRow } from '../types/phase-constant-row.type';

const GROUPS = ['common', 'gas', 'liquid', 'solid'] as const;

/** Published constants in display units; the value of a state carries the state in its name. */
export function toPhaseConstantRows(constants: CompoundPhaseConstants, units: QuantityUnits): PhaseConstantRow[] {
  return GROUPS.flatMap((group) =>
    PHASE_CONSTANTS.flatMap(({ key, symbol, subscript, superscript, name, unit, quantity }) => {
      const value = constants[group][key];
      if (value === undefined) return [];
      return [
        {
          id: `${group}:${key}`,
          symbol,
          subscript,
          superscript,
          name: group === 'common' ? name : `${name}, ${group}`,
          value: quantity ? units[quantity].toDisplay(value) : value,
          unit: quantity ? units[quantity].symbol : (unit ?? ''),
        },
      ];
    }),
  );
}
