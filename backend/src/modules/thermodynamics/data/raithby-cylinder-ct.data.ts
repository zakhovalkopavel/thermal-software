/**
 * Circular-cylinder C_t versus Pr. RohsenowHartnettCho1998 Table 4.2, C/L = 1.0.
 * C_bar_l uses (4.13). G = 0.772.
 */
export const RAITHBY_CYLINDER_CT: ReadonlyArray<{ pr: number; ct: number }> = [
  { pr: 0.71, ct: 0.103 },
  { pr: 6.0, ct: 0.109 },
  { pr: 100, ct: 0.097 },
  { pr: 2000, ct: 0.088 },
];
