import { PHYSICAL_CONSTANTS } from '../../../../src/common/thermal/constants/physical.constants';
import { RefKey } from '../../../../src/common/thermal/enum/ref-key.enum';
import { HeatTreatmentDatasetKind } from '../../../../src/modules/heat-treatment/enums/heat-treatment-dataset-kind.enum';
import { HeatTreatmentCatalogService } from '../../../../src/modules/heat-treatment/services/heat-treatment-catalog.service';
import { SolutionSurfaceTensionModel } from '../../../../src/modules/heat-treatment/types/solution-surface-tension-model.type';
import { HeatTreatmentDataset } from '../../../../src/modules/heat-treatment/utils/heat-treatment-dataset';
import { HeatTreatmentFormatValidator } from '../../../../src/modules/heat-treatment/utils/heat-treatment-format-validator';
import { LiLuSurfaceTension } from '../../../../src/modules/heat-treatment/utils/li-lu-surface-tension';

describe('LiLuSurfaceTension', () => {
  const kind = HeatTreatmentDatasetKind.SolutionSurfaceTensionModel;

  beforeEach(() => {
    HeatTreatmentDataset.resetCache();
  });

  function load(): SolutionSurfaceTensionModel {
    return new HeatTreatmentCatalogService()
      .getValidatedRecord(kind, 'li-lu-2001-coefficients') as SolutionSurfaceTensionModel;
  }

  it('loads Table 1 coefficients and rejects a mixed coefficients file', () => {
    expect(new HeatTreatmentCatalogService().listByKind(kind)).toHaveLength(1);
    const record = load();
    expect(record.basis.ref).toBe(RefKey.LiLu2001);
    expect(record.salts).toHaveLength(45);
    const sodiumChloride = record.salts?.find((row) => row.formula === 'NaCl');
    expect(sodiumChloride?.gammaInfinity).toBeCloseTo(-1.05e-6, 12);
    expect(sodiumChloride?.k).toBeCloseTo(1.2, 10);
    expect(sodiumChloride?.temperatureK).toBe(298.15);
    const sulfuric = record.salts?.find((row) => row.formula === 'H2SO4');
    expect(sulfuric?.gammaInfinity).toBeCloseTo(-6.75e-8, 14);
    const mixed = HeatTreatmentFormatValidator.validate(kind, {
      ...record,
      content: 'other',
    });
    expect(mixed.ok).toBe(false);
  });

  it('reduces Model 1 and Model 2 to equation (14) for one electrolyte', () => {
    const water = 0.072;
    const temperatureK = 298.15;
    const electrolyte = { gammaInfinity: -1.05e-6, k: 1.2, activity: 2 };
    const single = LiLuSurfaceTension.single(water, temperatureK, electrolyte);
    const model1 = LiLuSurfaceTension.model1(water, temperatureK, [electrolyte]);
    const model2 = LiLuSurfaceTension.model2(water, temperatureK, [electrolyte]);
    expect(single).toBeDefined();
    expect(model1).toBe(single);
    expect(model2).toBeCloseTo(single as number, 12);
    const logTerm = Math.log(1 / (1 + electrolyte.k * electrolyte.activity));
    const expected = water
      + PHYSICAL_CONSTANTS.GAS_CONSTANT_J_MOLK * temperatureK
        * electrolyte.gammaInfinity * logTerm;
    expect(single).toBeCloseTo(expected, 12);
    expect(single as number).toBeGreaterThan(water);
  });

  it('raises surface tension for negative Gamma and lowers it for positive Gamma', () => {
    const water = 0.072;
    const salt = LiLuSurfaceTension.single(
      water, 298.15, { gammaInfinity: -1e-6, k: 1, activity: 1 },
    );
    const acid = LiLuSurfaceTension.single(
      water, 298.15, { gammaInfinity: 1e-6, k: 1, activity: 1 },
    );
    expect(salt as number).toBeGreaterThan(water);
    expect(acid as number).toBeLessThan(water);
  });

  it('refuses a negative activity or a non-positive water surface tension', () => {
    expect(LiLuSurfaceTension.single(0.072, 298.15, {
      gammaInfinity: -1e-6, k: 1, activity: -0.1,
    })).toBeUndefined();
    expect(LiLuSurfaceTension.single(0, 298.15, {
      gammaInfinity: -1e-6, k: 1, activity: 1,
    })).toBeUndefined();
  });
});
