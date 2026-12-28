import { formatValue } from '@/shared/ui/calc';
import type { RegimeHint } from '../types/regime-hint.type';

/** CHF and MHF lines shown under the regime-window table. */
export function htcRegimeFluxLines(hint: RegimeHint): string[] {
  const lines: string[] = [];
  if (hint.q_crit_W_m2 !== undefined) {
    lines.push(`Critical heat flux: ${formatValue(hint.q_crit_W_m2)} W/m²`);
  }
  if (hint.q_min_W_m2 !== undefined) {
    lines.push(`Minimum heat flux: ${formatValue(hint.q_min_W_m2)} W/m²`);
  }
  return lines;
}
