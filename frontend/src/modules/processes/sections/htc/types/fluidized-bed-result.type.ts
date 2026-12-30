export type FluidizedBedResult = {
  U_mf_m_s: number;
  U_t_m_s: number;
  U_mf_supplied: boolean;
  voidage: number;
  h_wall_W_m2K: number;
  h_particle_W_m2K: number;
  regime: string;
  radiationSkippedReason?: string;
  finePowderWarning?: string;
};
