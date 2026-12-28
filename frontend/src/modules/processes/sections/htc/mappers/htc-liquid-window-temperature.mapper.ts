import { HTC_UI } from '../constants/htc-ui.constants';
import type { CompoundLiquidBounds } from '../../../../materials/types/compound-liquid-bounds.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import { snapHtcAutoselectKelvin } from './snap-htc-autoselect-kelvin.mapper';

/** Default liquid and wall temperatures inside the selected liquid window. */
export function htcLiquidWindowTemperature(
  bounds: Pick<CompoundLiquidBounds, 'capable' | 'Tmin_K' | 'Tmax_K'>,
  unit: HtcTemperatureUnit = HTC_UI.defaultTemperatureUnit,
): { T_fluid_K: number; T_surface_K: number } | null {
  if (!bounds.capable) return null;
  const Tmin = bounds.Tmin_K;
  const Tmax = bounds.Tmax_K;
  if (Tmin == null && Tmax == null) return null;
  const preferred = HTC_UI.solutionBath_K;
  const inside =
    (Tmin == null || preferred >= Tmin) && (Tmax == null || preferred <= Tmax);
  const rawFluid = inside
    ? preferred
    : Tmin != null && Tmax != null
      ? 0.5 * (Tmin + Tmax)
      : (Tmin ?? Tmax ?? preferred);
  const T_fluid_K = snapHtcAutoselectKelvin(rawFluid, unit, bounds);
  let rawSurface = T_fluid_K + HTC_UI.solutionSweepDeltaT_K;
  if (Tmax != null && rawSurface > Tmax) rawSurface = Tmax;
  if (Tmin != null && rawSurface < Tmin) rawSurface = Tmin;
  return { T_fluid_K, T_surface_K: snapHtcAutoselectKelvin(rawSurface, unit, bounds) };
}
