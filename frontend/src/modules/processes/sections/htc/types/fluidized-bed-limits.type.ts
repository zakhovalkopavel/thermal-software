/** The bed is fluidized when U_mf < U < U_t. */
export type FluidizedBedLimits = {
  U_mf_m_s: number;
  U_t_m_s: number;
  /** Flow velocity of the highest h. */
  U_hmax_m_s?: number;
};
