import { PURE_GAS_CONSTANTS } from '../constants/pure-gas-constants.constants';
import type { GasCompoundConstants } from '../../../types/gas-compound-constants.type';
import type { PureGasConstantRow } from '../types/pure-gas-constant-row.type';

/** Property × gas columns for the pure-gas constants ResultTable (omit rows with no values). */
export function toPureGasConstantRows(
  byGasId: Record<string, GasCompoundConstants | undefined>,
  gasIds: string[],
): PureGasConstantRow[] {
  return PURE_GAS_CONSTANTS.map((field) => {
    const row: PureGasConstantRow = { label: field.label, unit: field.unit };
    for (const id of gasIds) {
      const value = byGasId[id]?.[field.key];
      row[id] = typeof value === 'number' ? value : undefined;
    }
    return row;
  }).filter((row) => gasIds.some((id) => row[id] != null));
}
