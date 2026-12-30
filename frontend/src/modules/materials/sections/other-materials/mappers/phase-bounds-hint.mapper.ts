import type { QuantityUnits } from '@/shared/units';
import type { MaterialPhase } from '../../../types/material-phase.type';
import type { PhaseBounds } from '../types/phase-bounds.type';

const TEMPERATURE_DECIMALS = 1;
const PRESSURE_DIGITS = 4;

/** Transition temperatures that limit the state, in display units; null when none is published. */
export function toPhaseBoundsHint(
  phase: MaterialPhase,
  bounds: PhaseBounds | undefined,
  units: QuantityUnits,
): string | null {
  if (!bounds) return null;
  const T = (label: string, T_K: number | null | undefined) =>
    T_K == null
      ? null
      : `${label} ${units.temperature.toDisplay(T_K).toFixed(TEMPERATURE_DECIMALS)} ${units.temperature.symbol}`;
  const atP =
    bounds.boilingPointSource === 'vaporPressure' && bounds.P_Pa !== undefined
      ? ` at ${Number(units.pressure.toDisplay(bounds.P_Pa).toPrecision(PRESSURE_DIGITS))} ${units.pressure.symbol}`
      : '';
  const Tb = T('Tb', bounds.boilingPoint_K);
  const parts = [
    phase === 'gas' ? null : T('Tm', bounds.meltingPoint_K),
    phase === 'solid' || !Tb ? null : `${Tb}${atP}`,
    T('Td', bounds.decompositionTemperature_K),
    T('Td (est.)', bounds.estimatedDecompositionTemperature_K),
  ].filter((part) => part !== null);
  return parts.length > 0 ? parts.join(' · ') : null;
}
