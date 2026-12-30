import { celsiusToKelvin } from '@/shared/utils/celsius-to-kelvin';
import { kelvinToCelsius } from '@/shared/utils/kelvin-to-celsius';
import { HTC_UI } from '../constants/htc-ui.constants';
import type { HtcLiquidWindow } from '../types/htc-liquid-window.type';
import type { HtcTemperatureUnit } from '../types/htc-temperature-unit.type';
import { snapHtcKelvinToUnit } from './snap-htc-kelvin-to-unit.mapper';

type WindowBounds = Pick<HtcLiquidWindow, 'Tmin_K' | 'Tmax_K'> | null;

/** Integer autoselect temperature in the selected unit, kept inside the liquid window. */
export function snapHtcAutoselectKelvin(
  kelvin: number,
  unit: HtcTemperatureUnit,
  window: WindowBounds = null,
): number {
  const snapped = snapHtcKelvinToUnit(kelvin, unit) ?? kelvin;
  if (!window) return snapped;
  const inside = keepInsideWindow(snapped, unit, window);
  return inside ?? kelvin;
}

function keepInsideWindow(
  kelvin: number,
  unit: HtcTemperatureUnit,
  window: Pick<HtcLiquidWindow, 'Tmin_K' | 'Tmax_K'>,
): number | null {
  let display = unit === 'C' ? kelvinToCelsius(kelvin) : kelvin;
  let next = kelvin;
  const slack = HTC_UI.liquidWindowSlack_K;
  let steps = 0;
  while (window.Tmin_K != null && next < window.Tmin_K - slack && steps < HTC_UI.autoselectSnapMaxSteps) {
    display += 1;
    next = unit === 'C' ? celsiusToKelvin(display) : display;
    steps += 1;
  }
  steps = 0;
  while (window.Tmax_K != null && next > window.Tmax_K + slack && steps < HTC_UI.autoselectSnapMaxSteps) {
    display -= 1;
    next = unit === 'C' ? celsiusToKelvin(display) : display;
    steps += 1;
  }
  if (window.Tmin_K != null && next < window.Tmin_K - slack) return null;
  if (window.Tmax_K != null && next > window.Tmax_K + slack) return null;
  return next;
}
