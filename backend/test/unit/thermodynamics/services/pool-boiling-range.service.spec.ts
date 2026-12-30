import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { ChfFilmService } from '../../../../src/modules/thermodynamics/services/chf-film.service';
import { ChfService } from '../../../../src/modules/thermodynamics/services/chf.service';
import { PoolBoilingFilmService } from '../../../../src/modules/thermodynamics/services/pool-boiling-film.service';
import { PoolBoilingRangeService } from '../../../../src/modules/thermodynamics/services/pool-boiling-range.service';
import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { CorrelationName } from '../../../../src/modules/thermodynamics/enums/correlation-name.enum';
import { FlowRegime } from '../../../../src/modules/thermodynamics/types/flow-regime.type';
import { STANDARD_CONDITIONS } from '../../../../src/common/thermal/constants/standard-conditions.constants';
import { DimensionlessInputDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/dimensionless-input.dto';
import { DimensionlessResultDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/dimensionless-result.dto';

function rangeService(): PoolBoilingRangeService {
  const props = new CompoundFluidPropsService(new GasPropertiesService(), new TransportService());
  return new PoolBoilingRangeService(
    new ChfService(new ChfFilmService(props)),
    new PoolBoilingFilmService(props),
  );
}

const water = (T_surface_K: number): DimensionlessInputDto => ({
  geometry: FlowGeometry.POOL_BOILING,
  compoundId: 'water',
  phase: FluidPhase.Liquid,
  T_fluid_K: 293.15,
  T_surface_K,
  P_Pa: STANDARD_CONDITIONS.PRESSURE_PA,
} as DimensionlessInputDto);

describe('PoolBoilingRangeService', () => {
  it('keeps a modest water superheat below the critical heat flux', () => {
    const service = rangeService();
    expect(service.exceedsCritical(water(385))).toBe(false);
    expect(service.nucleateFlux(water(385))).toBeGreaterThan(0);
    expect(service.criticalFlux(water(385))).toBeGreaterThan(0);
  });

  it('marks a 181 °C wall past the critical heat flux', () => {
    const service = rangeService();
    expect(service.exceedsCritical(water(454.15))).toBe(true);
    expect(service.nucleateFlux(water(454.15))!).toBeGreaterThan(service.criticalFlux(water(454.15))!);
  });

  it('places the CHF wall between a modest superheat and a 181 °C wall', () => {
    const service = rangeService();
    const Tcrit = service.criticalSurfaceTemperatureK(water(385));
    expect(Tcrit).toBeGreaterThan(385);
    expect(Tcrit).toBeLessThan(454.15);
    expect(service.exceedsCritical(water(Tcrit! - 0.5))).toBe(false);
    expect(service.exceedsCritical(water(Tcrit! + 0.5))).toBe(true);
  });

  it('sets rangeValid false when the selected nucleate flux exceeds CHF', () => {
    const pack: DimensionlessResultDto = {
      Nu: 100,
      h_W_m2K: 9e5,
      correlation: CorrelationName.Rohsenow,
      regime: FlowRegime.NUCLEATE,
      isNatural: false,
      preferredUsed: false,
      rangeValid: true,
    };
    const marked = rangeService().apply(water(454.15), pack);
    expect(marked.rangeValid).toBe(false);
    expect(marked.warning).toMatch(/critical heat flux/i);
  });

  it('leaves a convection pack unchanged', () => {
    const pack: DimensionlessResultDto = {
      Nu: 10,
      h_W_m2K: 100,
      correlation: CorrelationName.ChurchillChu,
      regime: FlowRegime.NATURAL,
      isNatural: true,
      preferredUsed: false,
      rangeValid: true,
    };
    const marked = rangeService().apply({
      geometry: FlowGeometry.VERTICAL_PLATE,
      dimensions: { b: 0.4 },
      compoundId: 'water',
      phase: FluidPhase.Liquid,
      T_fluid_K: 293.15,
      T_surface_K: 313.15,
    } as DimensionlessInputDto, pack);
    expect(marked.rangeValid).toBe(true);
    expect(marked.warning).toBeUndefined();
  });
});
