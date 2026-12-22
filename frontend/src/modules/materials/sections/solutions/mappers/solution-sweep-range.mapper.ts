import { celsiusToKelvin } from '@/shared/utils/celsius-to-kelvin';
import { SOLUTIONS_UI } from '../constants/solutions-ui.constants';
import type { SolutionPropertyResult } from '../types/solution-property-result.type';

const ZERO_C_K = celsiusToKelvin(0);

/** Default homogeneous window: freeze-out or 0 °C up to boiling or saturation. */
export function solutionSweepRange(
  result: SolutionPropertyResult,
  axis: 'temperature' | 'massFraction',
): { from: number; to: number } {
  if (axis === 'temperature') {
    const from = Math.min(ZERO_C_K, result.temperatureK);
    const boiling = result.boilingTemperature.value;
    const to = boiling ?? result.temperatureK + SOLUTIONS_UI.sweepTemperaturePad_K;
    return { from, to: Math.max(to, from + SOLUTIONS_UI.sweepMinTemperatureSpan_K) };
  }
  const freeze = result.freezeOutConcentration?.value;
  const sat = result.saturationConcentration.value
    ?? result.boilingSaturation.value
    ?? Math.max(result.massFraction, SOLUTIONS_UI.sweepFallbackMassFraction);
  const from = freeze === null || freeze === undefined
    ? 0
    : Math.min(freeze, result.massFraction);
  return {
    from: Math.max(0, from),
    to: Math.max(sat, result.massFraction, from + SOLUTIONS_UI.sweepMinMassFractionSpan),
  };
}
