import { HTC_UI } from '../constants/htc-ui.constants';

/** Drop binary noise from a converted HTC temperature. */
export function roundHtcTemperature(value: number): number {
  return Number(value.toFixed(HTC_UI.temperatureDisplayDecimals));
}
