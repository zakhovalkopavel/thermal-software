import { LaliberteDensity } from '../../../../src/modules/heat-treatment/utils/laliberte-density';
import { HeatTreatmentDataset } from '../../../../src/modules/heat-treatment/utils/heat-treatment-dataset';
import { HeatTreatmentDatasetKind } from '../../../../src/modules/heat-treatment/enums/heat-treatment-dataset-kind.enum';
import { HeatTreatmentCatalogService } from '../../../../src/modules/heat-treatment/services/heat-treatment-catalog.service';
import { SolutionDensityDataset } from '../../../../src/modules/heat-treatment/types/solution-density-dataset.type';

/**
 * AlCl3 first SI row. Sheet density at this point is 999.04 kg/m³
 * with water density 997.0449 kg/m³.
 */
const ALCL3 = {
  c0: 221.6811,
  c1: 160.896,
  c2: 0.151254,
  c3: 0.0025,
  c4: 1500,
};

describe('LaliberteDensity', () => {
  afterEach(() => {
    HeatTreatmentDataset.resetCache();
  });

  it('reproduces the AlCl3 apparent volume and density', () => {
    const volume = LaliberteDensity.apparentSpecificVolume(0.0023, 25, ALCL3);
    const density = LaliberteDensity.density(0.0023, 25, 997.0449, ALCL3);
    expect(volume).toBeCloseTo(0.0001308087787343145, 12);
    expect(density).toBeCloseTo(999.0430148829893, 8);
  });

  it('returns the supplied water density at zero mass fraction', () => {
    expect(LaliberteDensity.density(0, 25, 997.0449, ALCL3)).toBeCloseTo(997.0449, 8);
  });

  it('refuses a mass fraction of 1 and a non-positive water density', () => {
    expect(LaliberteDensity.density(1, 25, 997.0449, ALCL3)).toBeUndefined();
    expect(LaliberteDensity.density(0.1, 25, 0, ALCL3)).toBeUndefined();
  });

  it('loads the promoted AlCl3 dataset and evaluates its first row', () => {
    const dataset = new HeatTreatmentCatalogService().getValidatedRecord(
      HeatTreatmentDatasetKind.SolutionDensityDataset,
      'laliberte-alcl3-density',
    ) as SolutionDensityDataset;
    const row = dataset.rows[0];
    expect(dataset.coefficients.c0).toBe(221.6811);
    expect(dataset.basis.ref).toBe('LaliberteCooper2004');
    expect(row.densityKgM3).toBe(999.5);
    expect(row.apparentVolumeExpM3Kg).toBe(-6.4e-05);
    expect(row).not.toHaveProperty('densityCalcKgM3');
    expect(row).not.toHaveProperty('waterDensityKgM3');
    expect(LaliberteDensity.withinFit(dataset, row.massFraction, row.temperatureC)).toBe(true);
    expect(
      LaliberteDensity.densityForSolute('AlCl3', row.massFraction, row.temperatureC, 997.0449),
    ).toBeCloseTo(999.0430148829893, 8);
  });
});
