/**
 * API comparison of printed nucleate-boiling HTC checkpoints.
 * `delta_W_m2K` is calculator h minus the printed source α.
 * Missing formula inputs stay `input-not-printed`; they are not invented.
 */
export const NUCLEATE_BOILING_HTC_CHECKPOINT_REGISTER = {
  mikheev1977Example41: {
    status: 'deviation',
    correlation: 'rohsenow',
    note: 'Printed α is Mikheev (4-11). Pool-boiling Auto is Rohsenow. ΔT and p are printed; Tsat is the catalogue Tb(p).',
    points: [
      { pressureBar: 10, delta_W_m2K: 257806.7472711758 },
      { pressureBar: 100, delta_W_m2K: 95396.94071508356 },
    ],
  },
  vdi2010Example1Alpha1: {
    status: 'deviation',
    correlation: 'gorenflo_pool',
    delta_W_m2K: 125.47153681418786,
  },
  vdi2010Example1Alpha2: {
    status: 'deviation',
    correlation: 'gorenflo_pool',
    delta_W_m2K: 559.080359492873,
  },
  vdi2010Table1WaterAlpha0Calc: {
    status: 'checked',
    note: 'Eq. (8) from the printed Pf. The pool-boiling calculator uses Table 1 α0,exp = 5.60.',
  },
  vdi2010Example2: {
    status: 'input-not-printed',
    note: 'Printed R22 α values. Gorenflo other-fluid n and F(p*) are implemented. R22 T_s, σ, and α0 are still not closed from printed inputs.',
  },
  kobaskoHtFundamentalsTable7: {
    status: 'input-not-printed',
    note: 'Printed Tolubinsky and Shekriladze HTC at q = 15 MW/m² for a water salt solution. The table header says water solution. Salt name, concentration, bath-to-Tsat link, W′′, and fluid properties are not printed.',
  },
} as const;
