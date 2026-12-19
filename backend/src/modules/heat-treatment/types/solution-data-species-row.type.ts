/**
 * Salt / ion / system row stored at model root (LiLu, Magomedov, Mohamad, Wang).
 */
export type SolutionDataSpeciesRow = {
  formula?: string;
  species?: string;
  a?: number;
  molarMassGPerMol?: number;
  temperatureK?: number;
  gammaInfinity?: number;
  k?: number;
  molalityMax?: number;
  aapd?: number;
  pointCount?: number;
  solubilityBelow20WtPercent?: boolean;
  alpha1?: number;
  alpha2?: number;
  referenceSeawaterMolality?: number;
  i?: string;
  j?: string;
  beta10?: number;
  beta20?: number;
  beta30?: number;
  beta0?: number;
  beta1T?: number;
  beta2T?: number;
  beta1P?: number;
  beta2P?: number;
};
