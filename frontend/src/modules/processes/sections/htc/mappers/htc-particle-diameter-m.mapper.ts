import { HTC_UI } from '../constants/htc-ui.constants';

/** Convert a displayed particle diameter in micrometres back into stored metres. */
export function htcParticleDiameterM(micrometres: number | null): number | null {
  if (micrometres === null) return null;
  return micrometres / HTC_UI.micrometresPerMetre;
}
