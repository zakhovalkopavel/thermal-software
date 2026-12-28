import { FLUID_REGISTRY } from '../../../common/thermal/compound/gas';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { KnownFluids } from './known-fluids';

/** Mole fractions of H2O and CO2 used by the Hottel–Mikheev gas-radiation model. */
export class GasRadiatingFractions {
  static of(dto: DimensionlessInputDto): { xH2O: number; xCO2: number } {
    if (dto.composition) {
      return {
        xH2O: dto.composition.H2O ?? 0,
        xCO2: dto.composition.CO2 ?? 0,
      };
    }
    const fluid = KnownFluids.normalize(dto.fluid);
    if (!fluid || fluid === 'gas_mix') return { xH2O: 0, xCO2: 0 };
    if (fluid === 'H2O') return { xH2O: 1, xCO2: 0 };
    if (fluid === 'CO2') return { xH2O: 0, xCO2: 1 };
    const compound = FLUID_REGISTRY[fluid];
    const composition = compound?.composition;
    if (composition) {
      return {
        xH2O: composition.H2O ?? 0,
        xCO2: composition.CO2 ?? 0,
      };
    }
    return { xH2O: 0, xCO2: 0 };
  }
}
