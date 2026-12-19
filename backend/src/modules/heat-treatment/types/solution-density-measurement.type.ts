/**
 * One printed density measurement from the Laliberté–Cooper 2004 SI.
 * Blank cells and the sheet's calculated columns are absent.
 */
export type SolutionDensityMeasurement = {
  usedInFit: boolean;
  temperatureC: number;
  massFraction: number;
  densityKgM3: number;
  ref: string;
  molality?: number;
  molarity?: number;
  apparentVolumeExpM3Kg?: number;
  inconsistentDensity?: string;
  inconsistentApparentVolume?: string;
  deltaDensity?: number;
  apparentMolarVolume?: number;
  relativeDensity?: number;
  relativeDensityResidual?: number;
  relativeDensityMilli?: number;
  apparentMolalVolumeCm3Mol?: number;
  molarRatio?: number;
  massPercent?: number;
  gramsPerLitre?: number;
  normality?: number;
};
