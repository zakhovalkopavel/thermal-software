/**
 * Kandlikar fluid-dependent factor F_fl.
 * RohsenowHartnettCho1998 Table 17.26 / p. 15.102.
 */
export const KANDLIKAR_FLUID_FACTOR: Readonly<Record<string, number>> = {
  water: 1,
  H2O: 1,
  h2o: 1,
};
