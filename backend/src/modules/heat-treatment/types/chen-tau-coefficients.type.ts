/**
 * Chen electrolyte-NRTL τ at 298.15 K (`property` `chenTau`).
 * `tauMca` is τ(m,ca); `tauCam` is τ(ca,m).
 */
export type ChenTauCoefficients = {
  tauMca: number;
  tauCam: number;
  sigma?: number;
};
