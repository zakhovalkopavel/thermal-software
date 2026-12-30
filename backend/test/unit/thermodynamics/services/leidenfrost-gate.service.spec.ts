import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { MetalThermalService } from '../../../../src/modules/metals/services/metal-thermal.service';
import { LeidenfrostPropsService } from '../../../../src/modules/thermodynamics/services/leidenfrost-props.service';
import { LeidenfrostGateService } from '../../../../src/modules/thermodynamics/services/leidenfrost-gate.service';
import { leidenfrostGate } from '../leidenfrost-gate.factory';
import { LeidenfrostContact } from '../../../../src/modules/thermodynamics/enums/leidenfrost-contact.enum';
import { LeidenfrostLiquidKind } from '../../../../src/modules/thermodynamics/enums/leidenfrost-liquid-kind.enum';
import { LeidenfrostModel } from '../../../../src/modules/thermodynamics/enums/leidenfrost-model.enum';
import { LeidenfrostWallClass } from '../../../../src/modules/thermodynamics/enums/leidenfrost-wall-class.enum';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { HeatTreatmentDataset } from '../../../../src/modules/heat-treatment/utils/heat-treatment-dataset';
import { HeatTreatmentDatasetKind } from '../../../../src/modules/heat-treatment/enums/heat-treatment-dataset-kind.enum';
import { CoolingCurveFilmCollapse } from '../../../../src/modules/thermodynamics/utils/cooling-curve-film-collapse';

function gate(metals: MetalThermalService = new MetalThermalService()): LeidenfrostGateService {
  const props = new CompoundFluidPropsService(new GasPropertiesService(), new TransportService());
  return leidenfrostGate(props, metals);
}

describe('LeidenfrostGateService', () => {
  it('returns no value for oil, polymer, mixture and salt without a curve', () => {
    for (const liquidKind of [
      LeidenfrostLiquidKind.Oil,
      LeidenfrostLiquidKind.Polymer,
      LeidenfrostLiquidKind.Mixture,
    ]) {
      const result = gate().evaluate({
        compoundId: 'water',
        liquidKind,
        T_fluid_K: 373.15,
        P_Pa: 101325,
      });
      expect(result.temperature_K).toBeUndefined();
      expect(result.reason).toMatch(/Measured curve required/);
    }
    const salt = gate().evaluate({
      compoundId: 'water',
      liquidKind: LeidenfrostLiquidKind.Salt,
      T_fluid_K: 373.15,
      P_Pa: 101325,
    });
    expect(salt.temperature_K).toBeUndefined();
    expect(salt.reason).toMatch(/salt solution/);
  });

  it('returns the printed water droplet temperature only for a droplet request', () => {
    const droplet = gate().evaluate({
      compoundId: 'water',
      contact: LeidenfrostContact.Droplet,
      T_fluid_K: 353.15,
      P_Pa: 101325,
    });
    expect(droplet.temperature_K).toBe(440);
    expect(droplet.model).toBe(LeidenfrostModel.WaterDroplet);
    const immersion = gate().evaluate({
      compoundId: 'water',
      contact: LeidenfrostContact.Immersion,
      T_fluid_K: 353.15,
      P_Pa: 101325,
      wallClass: LeidenfrostWallClass.Stainless,
      wallCompoundId: 'aluminum',
      surfaceFactorGamma: 1,
    });
    expect(immersion.model).not.toBe(LeidenfrostModel.WaterDroplet);
    expect(immersion.temperature_K).not.toBe(440);
  });

  it('uses Carbajo eq. (55) for subcooled Zircaloy immersion', () => {
    const result = gate().evaluate({
      compoundId: 'water',
      T_fluid_K: 353.15,
      T_sat_K: 373.15,
      P_Pa: 101325,
      wallClass: LeidenfrostWallClass.Zircaloy,
      wallCompoundId: 'aluminum',
      surfaceFactorGamma: 1,
    });
    expect(result.model).toBe(LeidenfrostModel.Carbajo);
    expect(result.temperature_K).toBeGreaterThan(373.15);
    expect(result.temperature_K).not.toBeCloseTo(373.15 + 7.5 * 20 + 140, 6);
  });

  it('takes the copper surface factor from Carbajo Table 6 when gamma is omitted', () => {
    const result = gate().evaluate({
      compoundId: 'water',
      T_fluid_K: 353.15,
      T_sat_K: 373.15,
      P_Pa: 101325,
      wallClass: LeidenfrostWallClass.Copper,
      wallCompoundId: 'copper',
    });
    expect(result.model).toBe(LeidenfrostModel.Carbajo);
    expect(result.temperature_K).toBeGreaterThan(373.15);
  });

  it('returns no value when the named cooling curve is absent', () => {
    const result = gate().evaluate({
      liquidKind: LeidenfrostLiquidKind.Oil,
      coolingCurveId: 'missing-curve',
      T_fluid_K: 333.15,
      P_Pa: 101325,
    });
    expect(result.temperature_K).toBeUndefined();
    expect(result.reason).toMatch(/not in the stored dataset/);
  });

  it('takes the larger of Carbajo and Kalinin (62) for subcooled stainless immersion', () => {
    const result = gate().evaluate({
      compoundId: 'water',
      T_fluid_K: 353.15,
      T_sat_K: 373.15,
      P_Pa: 101325,
      wallClass: LeidenfrostWallClass.Stainless,
      wallCompoundId: 'aluminum',
      surfaceFactorGamma: 1,
    });
    expect(result.model).toBe(LeidenfrostModel.KalininWetting);
    expect(result.temperature_K).toBeGreaterThan(373.15);
  });

  it('raises the Carbajo temperature when flow velocity supplies mass flux', () => {
    const still = gate().evaluate({
      compoundId: 'water',
      T_fluid_K: 353.15,
      T_sat_K: 373.15,
      P_Pa: 101325,
      wallCompoundId: 'aluminum',
      surfaceFactorGamma: 1,
      w_m_s: 0,
    });
    const flowing = gate().evaluate({
      compoundId: 'water',
      T_fluid_K: 353.15,
      T_sat_K: 373.15,
      P_Pa: 101325,
      wallCompoundId: 'aluminum',
      surfaceFactorGamma: 1,
      w_m_s: 5,
    });
    expect(still.temperature_K).toBeGreaterThan(373.15);
    expect(flowing.temperature_K).toBeGreaterThan(still.temperature_K!);
  });

  it('resolves aisi_304 wall properties for Carbajo eq. (55)', () => {
    const result = gate().evaluate({
      compoundId: 'water',
      T_fluid_K: 293.15,
      T_sat_K: 373.15,
      T_surface_K: 313.15,
      P_Pa: 101325,
      wallCompoundId: 'aisi_304',
      surfaceFactorGamma: 1,
      w_m_s: 5,
    });
    expect(result.model).toBe(LeidenfrostModel.Carbajo);
    expect(result.temperature_K).toBeGreaterThan(373.15);
  });

  it('uses Berenson for saturated water when wall properties are missing', () => {
    const result = gate().evaluate({
      compoundId: 'water',
      T_fluid_K: 373.15,
      P_Pa: 101325,
    });
    expect(result.model).toBe(LeidenfrostModel.Berenson);
    expect(result.temperature_K).toBeGreaterThan(373.15);
  });

  it('returns no value for FC-72 when surface tension is unsourced', () => {
    const result = gate().evaluate({
      compoundId: 'perfluorohexane',
      T_fluid_K: 329.75,
      P_Pa: 101325,
      wallCompoundId: 'aluminum',
    });
    expect(result.temperature_K).toBeUndefined();
  });

  it('uses Carbajo eq. (55) when gamma and wall properties are supplied', () => {
    const result = gate().evaluate({
      compoundId: 'water',
      T_fluid_K: 353.15,
      T_sat_K: 373.15,
      P_Pa: 101325,
      wallClass: LeidenfrostWallClass.Other,
      wallCompoundId: 'aluminum',
      surfaceFactorGamma: 1,
    });
    expect(result.model).toBe(LeidenfrostModel.Carbajo);
    expect(result.temperature_K).toBeGreaterThan(373.15);
  });

  it('leaves Carbajo above 0.4 MPa and uses Groeneveld–Stewart', () => {
    const result = gate().evaluate({
      compoundId: 'water',
      T_fluid_K: 303.15,
      T_sat_K: 373.15,
      P_Pa: 1.6e6,
      wallClass: LeidenfrostWallClass.Stainless,
      wallCompoundId: 'aluminum',
      surfaceFactorGamma: 1,
    });
    expect(result.model).toBe(LeidenfrostModel.GroeneveldStewart);
    expect(result.temperature_K).toBeGreaterThan(373.15);
  });

  it('warns when Kalinin is used on an untested cryogen', () => {
    const result = gate().evaluate({
      compoundId: 'neon',
      T_fluid_K: 27.1,
      P_Pa: 101325,
      wallCompoundId: 'copper',
      wallCoated: true,
    });
    expect(result.model).toBe(LeidenfrostModel.Kalinin);
    expect(result.warnings.join(' ')).toMatch(/not tested/);
    expect(result.warnings.join(' ')).toMatch(/coated/);
  });

  it('uses Henry for saturated water when wall properties are known', () => {
    const result = gate().evaluate({
      compoundId: 'water',
      T_fluid_K: 373.15,
      T_surface_K: 400,
      P_Pa: 101325,
      wallCompoundId: 'aluminum',
    });
    expect(result.model).toBe(LeidenfrostModel.Henry);
    expect(result.temperature_K).toBeGreaterThan(373.15);
  });

  it('keeps Carbajo on stainless above 50 K subcooling and warns', () => {
    const result = gate().evaluate({
      compoundId: 'water',
      T_fluid_K: 293.15,
      T_sat_K: 373.15,
      P_Pa: 101325,
      wallClass: LeidenfrostWallClass.Stainless,
      wallCompoundId: 'aluminum',
      surfaceFactorGamma: 1,
    });
    expect(result.model).toBe(LeidenfrostModel.Carbajo);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.temperature_K).toBeGreaterThan(373.15);
  });

  it('returns a forced Berenson temperature outside the gate order', () => {
    const result = gate().evaluate({
      compoundId: 'water',
      T_fluid_K: 293.15,
      T_sat_K: 373.15,
      P_Pa: 101325,
      wallCompoundId: 'aluminum',
      method: LeidenfrostModel.Berenson,
    });
    expect(result.model).toBe(LeidenfrostModel.Berenson);
    expect(result.temperature_K).toBeGreaterThan(373.15);
    expect(result.warnings.join(' ')).toMatch(/forced method/);
  });

  it('uses Peterson–Bajorek for a water vertical cylinder inside the printed range', () => {
    const result = gate().evaluate({
      compoundId: 'water',
      T_fluid_K: 353.15,
      T_sat_K: 373.15,
      P_Pa: 101325,
      geometry: FlowGeometry.VERTICAL_CYLINDER,
      wallCompoundId: 'aluminum',
    });
    expect(result.model).toBe(LeidenfrostModel.PetersonBajorek);
    expect(result.temperature_K).toBeGreaterThan(373.15);
  });

  it('uses the general Carbajo form for acetone on an alloy without an atomic weight', () => {
    const result = gate().evaluate({
      compoundId: 'acetone',
      T_fluid_K: 300,
      T_sat_K: 329.15,
      P_Pa: 101325,
      wallCompoundId: 'aisi_304',
      wallLambda_W_mK: 16,
      wallRho_kg_m3: 7900,
      wallCp_J_kgK: 500,
    });
    expect(result.model).toBe(LeidenfrostModel.CarbajoGeneral);
    expect(result.temperature_K).toBeGreaterThan(329.15);
    expect(result.warnings.join(' ')).toMatch(/boiling bath/);
  });

  it('holds the cryogen pipe-flow row', () => {
    const result = gate().evaluate({
      compoundId: 'nitrogen',
      T_fluid_K: 77,
      P_Pa: 101325,
      geometry: FlowGeometry.PIPE_CIRCULAR,
      massFlux_kg_m2s: 100,
      wallCompoundId: 'aluminum',
    });
    expect(result.temperature_K).toBeUndefined();
    expect(result.reason).toMatch(/Figure 5/);
  });

  it('uses Kalinin for a cryogen at rest when wall properties exist', () => {
    const result = gate().evaluate({
      compoundId: 'nitrogen',
      T_fluid_K: 77.3,
      P_Pa: 101325,
      wallCompoundId: 'copper',
    });
    expect(result.model).toBe(LeidenfrostModel.Kalinin);
    expect(result.temperature_K).toBeGreaterThan(77);
  });

  it('reads film collapse from stored Brito curves', () => {
    HeatTreatmentDataset.resetCache();
    const ids = HeatTreatmentDataset.listEntryIds(HeatTreatmentDatasetKind.QuenchCoolingCurve);
    expect(ids).toHaveLength(24);
    const reads = ids.map((id) => CoolingCurveFilmCollapse.read(id)!);
    expect(reads.every((read) => read.curveId)).toBe(true);
    const withFilm = reads.filter((read) => !read.noFilmStage);
    const withoutFilm = reads.filter((read) => read.noFilmStage);
    expect(withFilm.length + withoutFilm.length).toBe(24);
    if (withFilm[0]) {
      const result = gate().evaluate({
        compoundId: 'water',
        liquidKind: LeidenfrostLiquidKind.Oil,
        coolingCurveId: withFilm[0].curveId,
        T_fluid_K: 333.15,
        P_Pa: 101325,
      });
      expect(result.model).toBe(LeidenfrostModel.MeasuredCurve);
      expect(result.temperature_K).toBe(withFilm[0].temperature_K);
    }
    if (withoutFilm[0]) {
      const result = gate().evaluate({
        liquidKind: LeidenfrostLiquidKind.Oil,
        coolingCurveId: withoutFilm[0].curveId,
        T_fluid_K: 333.15,
        P_Pa: 101325,
      });
      expect(result.noFilmStage).toBe(true);
      expect(result.temperature_K).toBeUndefined();
    }
  });
});
