import { HTC_REGIME } from '../constants/htc-regime.constants';

/** Pool and film boiling plot h against medium temperature, not velocity. */
export function htcUsesTemperatureSweep(geometry: string): boolean {
  return geometry === HTC_REGIME.nucleateGeometry
    || (HTC_REGIME.filmGeometries as readonly string[]).includes(geometry);
}
