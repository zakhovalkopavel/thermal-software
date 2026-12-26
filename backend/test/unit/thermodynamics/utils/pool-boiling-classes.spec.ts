import { PoolBoilingFilmService } from '../../../../src/modules/thermodynamics/services/pool-boiling-film.service';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { StephanFluidClass } from '../../../../src/modules/thermodynamics/enums/stephan-fluid-class.enum';
import { STANDARD_CONDITIONS } from '../../../../src/common/thermal/constants/standard-conditions.constants';
import { PoolBoilingCorrelations } from '../../../../src/modules/thermodynamics/utils/pool-boiling-correlations';
import { GORENFLO_POOL } from '../../../../src/modules/thermodynamics/constants/gorenflo-pool.constants';
import { PoolBoilingProps } from '../../../../src/modules/thermodynamics/types/pool-boiling-props.type';

describe('Stephan classes and Gorenflo non-water', () => {
  let film: PoolBoilingFilmService;

  beforeEach(() => {
    const gasProps = new GasPropertiesService();
    const transport = new TransportService();
    film = new PoolBoilingFilmService(new CompoundFluidPropsService(gasProps, transport));
  });

  const waterDto = {
    geometry: FlowGeometry.POOL_BOILING,
    compoundId: 'water',
    phase: FluidPhase.Liquid,
    T_fluid_K: 373.15,
    T_surface_K: 385,
    P_Pa: STANDARD_CONDITIONS.PRESSURE_PA,
  };

  const hydrocarbon = (overrides: Partial<PoolBoilingProps> = {}): PoolBoilingProps => ({
    rho_l: 600,
    rho_v: 5,
    mu_l: 2e-4,
    lambda_l: 0.12,
    Cp_l: 2200,
    sigma: 0.015,
    h_fg: 3.5e5,
    Pc_Pa: 4e6,
    Mr_kg_mol: 0.072,
    T_sat_K: 340,
    T_wall_K: 355,
    deltaT_K: 15,
    P_Pa: 2e5,
    g_m_s2: 9.81,
    Csf: 0.015,
    n: 1.7,
    Rp_um: 1,
    copperCylinder: false,
    Ra_um: 0.4,
    capillaryLength_m: 0.002,
    isWater: false,
    ...overrides,
  });

  it('keeps water Stephan on eq. (6)', () => {
    const props = film.resolve(waterDto);
    expect(props.isWater).toBe(true);
    const water = PoolBoilingCorrelations.alpha(CorrelationName.StephanAbdelsalam, props);
    const forced = PoolBoilingCorrelations.alpha(CorrelationName.StephanAbdelsalam, {
      ...props, stephanClass: StephanFluidClass.Water,
    });
    expect(water).toBeGreaterThan(0);
    expect(forced).toBeCloseTo(water!, 8);
  });

  it('dispatches hydrocarbon, refrigerant, cryogen, and general classes', () => {
    const base = hydrocarbon();
    const general = PoolBoilingCorrelations.alpha(CorrelationName.StephanAbdelsalam, base);
    const hydro = PoolBoilingCorrelations.alpha(CorrelationName.StephanAbdelsalam, {
      ...base, stephanClass: StephanFluidClass.Hydrocarbon,
    });
    const refrigerant = PoolBoilingCorrelations.alpha(CorrelationName.StephanAbdelsalam, {
      ...base, stephanClass: StephanFluidClass.Refrigerant,
    });
    expect(general).toBeGreaterThan(0);
    expect(hydro).toBeGreaterThan(0);
    expect(refrigerant).toBeGreaterThan(0);
    expect(PoolBoilingCorrelations.alpha(CorrelationName.StephanAbdelsalam, {
      ...base, stephanClass: StephanFluidClass.Cryogen,
    })).toBeUndefined();
    const cryogen = PoolBoilingCorrelations.alpha(CorrelationName.StephanAbdelsalam, {
      ...base,
      stephanClass: StephanFluidClass.Cryogen,
      wallLambda_W_mK: 400,
      wallRho_kg_m3: 8960,
      wallCp_J_kgK: 385,
    });
    expect(cryogen).toBeGreaterThan(0);
  });

  it('uses other-fluid Gorenflo n and F(p*) and copper F_W = 1 without wall props', () => {
    const water = film.resolve(waterDto);
    const waterAlpha = PoolBoilingCorrelations.gorenflo(water);
    expect(waterAlpha).toBeGreaterThan(0);

    const other = hydrocarbon({ alpha0_W_m2K: 4000 });
    const otherAlpha = PoolBoilingCorrelations.gorenflo(other);
    expect(otherAlpha).toBeGreaterThan(0);
    const pStar = other.P_Pa / other.Pc_Pa;
    const n = GORENFLO_POOL.otherN0 - GORENFLO_POOL.otherNSlope * (pStar ** GORENFLO_POOL.otherNPExponent);
    expect(n).not.toBeCloseTo(
      GORENFLO_POOL.waterN0 - GORENFLO_POOL.waterNSlope * (pStar ** GORENFLO_POOL.waterNPExponent),
      4,
    );

    const steel = PoolBoilingCorrelations.gorenflo({
      ...other,
      wallLambda_W_mK: 50,
      wallRho_kg_m3: 7800,
      wallCp_J_kgK: 470,
    });
    expect(steel).toBeGreaterThan(0);
    expect(steel).toBeLessThan(otherAlpha!);
  });

  it('refuses other-fluid Gorenflo without α0', () => {
    expect(PoolBoilingCorrelations.gorenflo(hydrocarbon())).toBeUndefined();
  });
});
