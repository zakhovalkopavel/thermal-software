/** Convective / radiative HTC split for a radiating gas. */
export type GasRadiationSplit = {
  h_conv_W_m2K: number;
  h_rad_W_m2K?: number;
  h_W_m2K: number;
  shareConv?: number;
  shareRad?: number;
  meanBeamLength_m?: number;
  radiationSkippedReason?: string;
};
