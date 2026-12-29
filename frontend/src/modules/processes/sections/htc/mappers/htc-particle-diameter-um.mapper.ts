import { HTC_UI } from '../constants/htc-ui.constants';

/** Convert a stored particle diameter in metres into micrometres for the form. */
export function htcParticleDiameterUm(metres: number | null): number | null {
  if (metres === null) return null;
  return metres * HTC_UI.micrometresPerMetre;
}
