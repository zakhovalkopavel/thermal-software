import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { HtcHintRegime } from '../../../../src/modules/thermodynamics/enums/htc-hint-regime.enum';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { ChfFilmService } from '../../../../src/modules/thermodynamics/services/chf-film.service';
import { ChfService } from '../../../../src/modules/thermodynamics/services/chf.service';
import { HtcRegimeHintService } from '../../../../src/modules/thermodynamics/services/htc-regime-hint.service';
import { PoolBoilingFilmService } from '../../../../src/modules/thermodynamics/services/pool-boiling-film.service';
import { PoolBoilingRangeService } from '../../../../src/modules/thermodynamics/services/pool-boiling-range.service';
import { LeidenfrostPropsService } from '../../../../src/modules/thermodynamics/services/leidenfrost-props.service';
import { LeidenfrostGateService } from '../../../../src/modules/thermodynamics/services/leidenfrost-gate.service';
import { MetalThermalService } from '../../../../src/modules/metals/services/metal-thermal.service';
import { DimensionlessInputDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/dimensionless-input.dto';
import { LeidenfrostLiquidKind } from '../../../../src/modules/thermodynamics/enums/leidenfrost-liquid-kind.enum';
import { LeidenfrostWallClass } from '../../../../src/modules/thermodynamics/enums/leidenfrost-wall-class.enum';

function hintService(): HtcRegimeHintService {
  const props = new CompoundFluidPropsService(new GasPropertiesService(), new TransportService());
  const chf = new ChfService(new ChfFilmService(props));
  const gate = new LeidenfrostGateService(new LeidenfrostPropsService(props, new MetalThermalService()));
  return new HtcRegimeHintService(
    chf,
    new PoolBoilingRangeService(chf, new PoolBoilingFilmService(props)),
    gate,
  );
}

const water = (extra: Partial<DimensionlessInputDto>): DimensionlessInputDto => ({
  geometry: FlowGeometry.VERTICAL_PLATE,
  dimensions: { b: 0.4 },
  compoundId: 'water',
  phase: FluidPhase.Liquid,
  T_fluid_K: 373.15,
  P_Pa: 101325,
  ...extra,
} as DimensionlessInputDto);

describe('HtcRegimeHintService', () => {
  it('names condensation when a vapour surface is colder than the vapour and Tsat', () => {
    const hint = hintService().forFluid({
      geometry: FlowGeometry.CONDENSATION_VERTICAL_PLATE,
      dimensions: { b: 0.5 },
      fluid: 'H2O',
      T_fluid_K: 400,
      T_surface_K: 350,
      P_Pa: 101325,
    } as DimensionlessInputDto);
    expect(hint.regime).toBe(HtcHintRegime.Condensation);
  });

  it('names convection when liquid water is below boiling', () => {
    const hint = hintService().forFluid(water({ T_fluid_K: 350, T_surface_K: 340 }));
    expect(hint.regime).toBe(HtcHintRegime.Convection);
  });

  it('names water nucleate boiling between onset and Leidenfrost at 1 atm', () => {
    const hint = hintService().forFluid(water({
      T_surface_K: 385,
      surface: { wallCompoundId: 'aluminum' },
    }));
    expect(hint.regime).toBe(HtcHintRegime.Nucleate);
    expect(hint.leidenfrostTemperature_K).toBeGreaterThan(385);
    expect(hint.q_crit_W_m2).toBeGreaterThan(0);
    expect(hint.criticalTemperature_K).toBeGreaterThan(385);
    expect(hint.criticalTemperature_K).toBeLessThan(hint.leidenfrostTemperature_K!);
  });

  it('leaves water unnamed when the nucleate flux is past CHF and below Leidenfrost', () => {
    const hint = hintService().forFluid(water({
      T_fluid_K: 293.15,
      T_surface_K: 454.15,
      surface: { wallClass: LeidenfrostWallClass.Stainless },
    }));
    expect(hint.regime).toBeNull();
    expect(hint.notes.join(' ')).toMatch(/critical heat flux/i);
    expect(hint.q_crit_W_m2).toBeGreaterThan(0);
  });

  it('names water film boiling above the Leidenfrost temperature', () => {
    const hint = hintService().forFluid(water({
      T_surface_K: 520,
      surface: { wallCompoundId: 'aluminum' },
    }));
    expect(hint.regime).toBe(HtcHintRegime.Film);
  });

  it('leaves oil unnamed when no cooling curve is supplied', () => {
    const hint = hintService().forFluid(water({
      T_surface_K: 400,
      surface: { liquidKind: LeidenfrostLiquidKind.Oil },
    }));
    expect(hint.regime).toBeNull();
    expect(hint.notes.join(' ')).toMatch(/Measured curve required/i);
  });

  it('leaves a salt solution unnamed for Leidenfrost', () => {
    const hint = hintService().forFluid(water({
      T_surface_K: 400,
      surface: { liquidKind: LeidenfrostLiquidKind.Salt },
    }));
    expect(hint.regime).toBeNull();
    expect(hint.notes.join(' ')).toMatch(/salt solution/i);
  });

  it('names acetone nucleate boiling when wall properties are supplied', () => {
    const hint = hintService().forFluid({
      geometry: FlowGeometry.VERTICAL_PLATE,
      dimensions: { b: 0.4 },
      compoundId: 'acetone',
      phase: FluidPhase.Liquid,
      T_fluid_K: 329.15,
      T_surface_K: 340,
      P_Pa: 101325,
      surface: { wallCompoundId: 'aluminum' },
    } as DimensionlessInputDto);
    expect(hint.leidenfrostTemperature_K).toBeGreaterThan(340);
    expect(hint.regime).toBe(HtcHintRegime.Nucleate);
  });

  it('does not name nucleate versus film when Leidenfrost is unavailable', () => {
    const hint = hintService().forFluid(water({ T_surface_K: 400, P_Pa: 200000 }));
    expect(hint.regime).toBeNull();
    expect(hint.missingBoundaries.join(' ')).toMatch(/Leidenfrost/i);
  });

  it('leaves the regime unnamed when surface temperature is missing', () => {
    const hint = hintService().forFluid(water({}));
    expect(hint.regime).toBeNull();
    expect(hint.missingBoundaries.join(' ')).toMatch(/Surface temperature/i);
  });

  it('names convection for a gas whose surface is not condensing', () => {
    const hint = hintService().forFluid({
      geometry: FlowGeometry.PIPE_CIRCULAR,
      dimensions: { a: 0.05 },
      fluid: 'N2',
      T_fluid_K: 400,
      T_surface_K: 350,
      P_Pa: 101325,
    } as DimensionlessInputDto);
    expect(hint.regime).toBe(HtcHintRegime.Convection);
  });

  it('reports an unknown salt threshold and still names solution convection', () => {
    const hint = hintService().forSolution({
      temperatureK: 293.15,
      T_surface_K: 313.15,
      boilingTemperature_K: 373.15,
    });
    expect(hint.regime).toBe(HtcHintRegime.Convection);
    expect(hint.missingBoundaries.join(' ')).toMatch(/threshold is unknown/i);
  });
});
