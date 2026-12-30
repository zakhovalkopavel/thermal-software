import { FlowGeometry } from '../../../../src/modules/thermodynamics/enums/flow-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { DimensionlessInputDto } from '../../../../src/modules/thermodynamics/dto/dimensionless/dimensionless-input.dto';
import { HtcBoilingTemperature } from '../../../../src/modules/thermodynamics/utils/htc-boiling-temperature';

describe('HtcBoilingTemperature', () => {
  it('reads water boiling near 373 K at 1 atm from a catalogue liquid', () => {
    const Tsat = HtcBoilingTemperature.of({
      geometry: FlowGeometry.VERTICAL_PLATE,
      compoundId: 'water',
      phase: FluidPhase.Liquid,
      P_Pa: 101325,
    } as DimensionlessInputDto);
    expect(Tsat).toBeGreaterThan(370);
    expect(Tsat).toBeLessThan(376);
    expect(HtcBoilingTemperature.isWater({
      geometry: FlowGeometry.VERTICAL_PLATE,
      fluid: 'H2O',
    } as DimensionlessInputDto)).toBe(true);
  });

  it('uses water as the mixture boiling identity when H2O is present', () => {
    const Tsat = HtcBoilingTemperature.of({
      geometry: FlowGeometry.PIPE_CIRCULAR,
      fluid: 'gas_mix',
      composition: { H2O: 0.2, N2: 0.8 },
      P_Pa: 101325,
    } as DimensionlessInputDto);
    expect(Tsat).toBeGreaterThan(370);
  });

  it('prefers an override, else the pressure boiling point, over a subcooled bath', () => {
    const dto = {
      geometry: FlowGeometry.POOL_BOILING,
      compoundId: 'water',
      phase: FluidPhase.Liquid,
      T_fluid_K: 293.15,
      P_Pa: 101325,
    } as DimensionlessInputDto;
    expect(HtcBoilingTemperature.saturationK(dto, 380)).toBe(380);
    expect(HtcBoilingTemperature.saturationK(dto)).toBeGreaterThan(370);
    expect(HtcBoilingTemperature.saturationK(dto)).toBeLessThan(376);
  });

  it('returns undefined when the fluid identity cannot supply a boiling point', () => {
    expect(HtcBoilingTemperature.of({
      geometry: FlowGeometry.PIPE_CIRCULAR,
      fluid: 'gas_mix',
      composition: { N2: 1 },
    } as DimensionlessInputDto)).toBeUndefined();
  });
});
