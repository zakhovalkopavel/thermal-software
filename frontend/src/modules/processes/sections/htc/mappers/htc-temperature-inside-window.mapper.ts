import { HTC_UI } from '../constants/htc-ui.constants';
import type { HtcLiquidWindow } from '../types/htc-liquid-window.type';

/** True when T sits inside the liquid window, including the comparison slack. */
export function htcTemperatureInsideWindow(
  temperatureK: number | null,
  window: Pick<HtcLiquidWindow, 'capable' | 'Tmin_K' | 'Tmax_K'>,
): boolean {
  if (temperatureK == null || !window.capable) return false;
  const slack = HTC_UI.liquidWindowSlack_K;
  if (window.Tmin_K != null && temperatureK < window.Tmin_K - slack) return false;
  if (window.Tmax_K != null && temperatureK > window.Tmax_K + slack) return false;
  return true;
}
