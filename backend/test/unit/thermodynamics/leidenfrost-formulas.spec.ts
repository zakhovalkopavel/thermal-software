import { CompoundGasConstants, CompoundLiquidBounds, CompoundLiquidValue } from '../../../src/common/thermal/utils/compound-data';
import { CompoundPropertyResolver } from '../../../src/common/thermal/utils/compound-properties/compound-property-resolver';
import { CompoundSolidDensity } from '../../../src/common/thermal/utils/compound-data';
import { SolidCompoundResolve } from '../../../src/modules/thermodynamics/utils/solid-compound-resolve';
import { BaumeisterSimon } from '../../../src/modules/thermodynamics/utils/baumeister-simon';
import { CarbajoLeidenfrost } from '../../../src/modules/thermodynamics/utils/carbajo-leidenfrost';
import { DhirMinimumFilm } from '../../../src/modules/thermodynamics/utils/dhir-minimum-film';
import { DeSalvePanella } from '../../../src/modules/thermodynamics/utils/de-salve-panella';
import { KalininLeidenfrost } from '../../../src/modules/thermodynamics/utils/kalinin-leidenfrost';
import { LeidenfrostIdentity } from '../../../src/modules/thermodynamics/utils/leidenfrost-identity';
import { LeidenfrostWallClass } from '../../../src/modules/thermodynamics/enums/leidenfrost-wall-class.enum';
import { FlowGeometry } from '../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { LeidenfrostAtomicWeight } from '../../../src/modules/thermodynamics/utils/leidenfrost-atomic-weight';
import { CompoundFluidPropsService } from '../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../src/modules/thermodynamics/services/transport.service';

const fluidProps = new CompoundFluidPropsService(new GasPropertiesService(), new TransportService());

function liquidAt(compoundId: string, P_Pa = 101325) {
  const T_sat_K = CompoundLiquidBounds.forCompound(compoundId, P_Pa).boilingPoint_K!;
  const compound = CompoundLiquidValue.forTransport(compoundId);
  const resolver = new CompoundPropertyResolver(compound);
  const props = fluidProps.resolve(compound, T_sat_K, P_Pa, true);
  return {
    T_sat_K,
    Tc: CompoundGasConstants.forCompound(compoundId).criticalTemperature_K!,
    mu: props.mu_Pa_s,
    sigma: resolver.surfaceTension(T_sat_K),
  };
}

function aluminum() {
  const { compound } = SolidCompoundResolve.fromId('aluminum');
  const resolver = new CompoundPropertyResolver(compound);
  const T = 400;
  return {
    lambda: resolver.thermalConductivity(T),
    rho: CompoundSolidDensity.kgPerM3('aluminum')!,
    cp: resolver.heatCapacity(T) / compound.Mr,
    atomicWeight: LeidenfrostAtomicWeight.of('aluminum')!,
  };
}

describe('Leidenfrost formulas', () => {
  it('reproduces Carbajo isothermal superheats for water, ethanol and benzene', () => {
    const water = liquidAt('water');
    const ethanol = liquidAt('ethanol');
    const benzene = liquidAt('benzene');
    expect(CarbajoLeidenfrost.isothermalWaterK(water.Tc, water.T_sat_K, water.mu)).toBeCloseTo(60, 0);
    expect(CarbajoLeidenfrost.isothermalEthanolK(ethanol.Tc, ethanol.T_sat_K, ethanol.mu)).toBeCloseTo(70, 0);
    expect(CarbajoLeidenfrost.isothermalGeneralK(benzene.Tc, benzene.T_sat_K, benzene.mu)).toBeCloseTo(70, 0);
  });

  it('gives nitrogen a general isothermal superheat above 1000 K', () => {
    const nitrogen = liquidAt('nitrogen');
    expect(CarbajoLeidenfrost.isothermalGeneralK(nitrogen.Tc, nitrogen.T_sat_K, nitrogen.mu)).toBeGreaterThan(1000);
  });

  it('keeps Dhir at 473 K when subcooling is zero', () => {
    expect(DhirMinimumFilm.temperatureK(0)).toBe(473);
    expect(CarbajoLeidenfrost.stainlessShortcutK(0)).toBe(130);
  });

  it('places Baumeister–Simon near the Bernardin Table 6 temperatures', () => {
    const wall = aluminum();
    const cases: Array<[string, number]> = [
      ['acetone', 130],
      ['benzene', 171],
      ['water', 156],
    ];
    for (const [id, printedC] of cases) {
      const liquid = liquidAt(id);
      const kelvin = BaumeisterSimon.temperatureK({
        T_f_K: liquid.T_sat_K,
        criticalTemperature_K: liquid.Tc,
        wallRho_kg_m3: wall.rho,
        wallAtomicWeight: wall.atomicWeight,
        sigma_N_m: liquid.sigma,
        wallLambda_W_mK: wall.lambda,
        wallCp_J_kgK: wall.cp,
      });
      expect(Math.abs(kelvin - 273.15 - printedC)).toBeLessThan(15);
    }
  });

  it('evaluates the Carbajo general immersion terms', () => {
    const water = liquidAt('water');
    const wall = aluminum();
    const beta = CarbajoLeidenfrost.beta(
      { lambda: 0.68, rho: 958, cp: 4216 },
      { lambda: wall.lambda, rho: wall.rho, cp: wall.cp },
    );
    const deltaTiso = CarbajoLeidenfrost.isothermalWaterK(water.Tc, water.T_sat_K, water.mu);
    const a = CarbajoLeidenfrost.subcoolingFactor({
      liquidCp: 4216,
      h_fg: 2.257e6,
      h_f: 4.19e5,
      beta,
      wallCp: wall.cp,
      deltaTiso_K: deltaTiso,
    });
    expect(CarbajoLeidenfrost.flowFactor(0)).toBe(1);
    expect(CarbajoLeidenfrost.flowFactor(1)).toBe(1);
    expect(CarbajoLeidenfrost.flowFactor(500)).toBe(CarbajoLeidenfrost.flowFactor(400));
    expect(CarbajoLeidenfrost.generalSuperheatK({
      deltaTiso_K: deltaTiso,
      beta,
      gamma: 1,
      massFlux_kg_m2s: 0,
      a,
      deltaT_sub_K: 20,
    })).toBeGreaterThan(deltaTiso);
  });

  it('returns a De Salve–Panella temperature above saturation', () => {
    const nitrogen = liquidAt('nitrogen');
    const wall = aluminum();
    const temperature = DeSalvePanella.temperatureK({
      T_sat_K: nitrogen.T_sat_K,
      criticalTemperature_K: nitrogen.Tc,
      massFlux_kg_m2s: 100,
      wallLambda: wall.lambda,
      wallRho: wall.rho,
      wallCp: wall.cp,
    });
    expect(temperature).toBeGreaterThan(nitrogen.T_sat_K);
  });

  it('maps wall class and pipe geometry from catalogue ids', () => {
    expect(LeidenfrostIdentity.wallClass({ T_fluid_K: 300, P_Pa: 101325, wallCompoundId: 'zircaloy-4' }))
      .toBe(LeidenfrostWallClass.Zircaloy);
    expect(LeidenfrostIdentity.wallClass({ T_fluid_K: 300, P_Pa: 101325, wallCompoundId: 'aisi_304' }))
      .toBe(LeidenfrostWallClass.Stainless);
    expect(LeidenfrostIdentity.wallClass({ T_fluid_K: 300, P_Pa: 101325, wallCompoundId: 'aisi-304' }))
      .toBe(LeidenfrostWallClass.Stainless);
    expect(LeidenfrostIdentity.wallClass({ T_fluid_K: 300, P_Pa: 101325, wallCompoundId: 'copper' }))
      .toBe(LeidenfrostWallClass.Copper);
    expect(LeidenfrostIdentity.wallClass({ T_fluid_K: 300, P_Pa: 101325, wallCompoundId: 'aluminum' }))
      .toBe(LeidenfrostWallClass.Other);
    expect(LeidenfrostIdentity.isPipe(FlowGeometry.PIPE_CIRCULAR)).toBe(true);
    expect(LeidenfrostIdentity.isPipe(FlowGeometry.VERTICAL_PLATE)).toBe(false);
    expect(LeidenfrostIdentity.catalogueId({ fluid: 'H2O', T_fluid_K: 373.15, P_Pa: 101325 })).toBe('water');
    expect(LeidenfrostAtomicWeight.of(undefined, 55.8)).toBe(55.8);
    expect(LeidenfrostAtomicWeight.of('aisi_304')).toBeUndefined();
  });

  it('returns a Kalinin temperature between saturation and the critical point', () => {
    const nitrogen = liquidAt('nitrogen');
    const wall = aluminum();
    const compound = CompoundLiquidValue.forTransport('nitrogen');
    const props = fluidProps.resolve(compound, nitrogen.T_sat_K, 101325, true);
    const temperature = KalininLeidenfrost.temperatureK({
      T_sat_K: nitrogen.T_sat_K,
      criticalTemperature_K: nitrogen.Tc,
      liquidLambda: props.lambda,
      liquidRho: props.rho_kg_m3,
      liquidCp: props.Cp_J_kgK,
      wallLambda: wall.lambda,
      wallRho: wall.rho,
      wallCp: wall.cp,
    });
    expect(temperature).toBeGreaterThan(nitrogen.T_sat_K);
    expect(temperature).toBeLessThan(nitrogen.Tc);
  });
});
