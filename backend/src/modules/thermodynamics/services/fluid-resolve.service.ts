import { Injectable } from '@nestjs/common';
import { GasPropertiesService } from './gas-properties.service';
import { TransportService } from './transport.service';
import { CompoundFluidPropsService } from './compound-fluid-props.service';
import { FluidPhase } from '../enums/fluid-phase.enum';
import { Species } from '../enums/species.enum';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { KnownFluids } from '../utils/known-fluids';
import { GasDensity } from '../utils/density/gas-density';
import { FLUID_REGISTRY } from '../../../common/thermal/compound/gas';
import { CompoundValueBuilder } from '../../../common/thermal/utils/compound-data';
import { FlatFluidInput } from '../types/flat-fluid-input.type';
import { FluidTransportScalars } from '../types/fluid-transport-scalars.type';
import { ResolvedFluidProps } from '../types/resolved-fluid-props.type';
import { LiquidFluidResolve } from '../utils/liquid-fluid-resolve';
import { CompoundValue } from '../../../common/thermal/types/compound-value.type';

/**
 * Resolves fluid transport properties from the flat fluid interface.
 * `scalars` is the tiny core; `rich` adds validity for API packs.
 */
@Injectable()
export class FluidResolveService {
  constructor(
    private readonly gasProps: GasPropertiesService,
    private readonly transport: TransportService,
    private readonly compoundFluidProps: CompoundFluidPropsService,
  ) {}

  scalars(input: FlatFluidInput): FluidTransportScalars | null {
    const packed = this.resolve(input, false);
    if (!packed) return null;
    return {
      rho_kg_m3: packed.rho_kg_m3,
      mu_Pa_s: packed.mu_Pa_s,
      Cp_J_kgK: packed.Cp_J_kgK,
      lambda: packed.lambda,
      nu_m2s: packed.nu_m2s,
    };
  }

  rich(input: FlatFluidInput): ResolvedFluidProps | null {
    return this.resolve(input, true);
  }

  private resolve(input: FlatFluidInput, rich: boolean): ResolvedFluidProps | null {
    const T = input.T_fluid_K;
    if (!T || T <= 0) return null;
    const P = input.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA;

    if (input.phase === FluidPhase.Liquid) {
      return this.resolveLiquidFluid(input, T, P, rich);
    }

    if (input.compoundId) {
      try {
        const compound = CompoundValueBuilder.fromId(input.compoundId);
        return this.fromCompound(compound, T, P, rich);
      } catch {
        return null;
      }
    }

    const fluid = KnownFluids.normalize(input.fluid);
    if (fluid && fluid !== 'gas_mix') {
      const compound = FLUID_REGISTRY[fluid];
      if (!compound) return null;
      return this.fromCompound(compound, T, P, rich);
    }

    if (!input.composition) return null;
    return this.fromMixture(input.composition as Partial<Record<Species, number>>, T, P, rich);
  }

  private fromCompound(
    compound: CompoundValue,
    T: number,
    P: number,
    rich: boolean,
  ): ResolvedFluidProps {
    const props = this.compoundFluidProps.resolve(compound, T, P);
    return this.pack(props, rich);
  }

  private fromMixture(
    mole: Partial<Record<Species, number>>,
    T: number,
    P: number,
    rich: boolean,
  ): ResolvedFluidProps {
    const M = this.gasProps.molecularWeight(mole);
    const rho = GasDensity.forMixture(mole, T, P);
    if (!rich) {
      const mu = this.transport.viscosityMix(mole, T, P);
      const Cp = this.gasProps.cpMixture(mole, T) / M;
      const cpBySp = this.cpBySpecies(mole, T);
      const lambda = this.transport.thermalConductivityMix(mole, T, cpBySp, P);
      return { rho_kg_m3: rho, mu_Pa_s: mu, Cp_J_kgK: Cp, lambda, nu_m2s: mu / rho };
    }
    const muR = this.transport.viscosityMixResult(mole, T, P);
    const cpR = this.gasProps.cpMixtureResult(mole, T);
    const Cp = cpR.value / M;
    const cpBySp = this.cpBySpecies(mole, T);
    const lamR = this.transport.thermalConductivityMixResult(mole, T, cpBySp, P);
    const validity = !cpR.mixtureValidity.allInRange ? cpR.validity
      : !muR.mixtureValidity.allInRange ? muR.validity
        : lamR.validity;
    return {
      rho_kg_m3: rho,
      mu_Pa_s: muR.value,
      Cp_J_kgK: Cp,
      lambda: lamR.value,
      nu_m2s: muR.value / rho,
      validity,
      mixtureValidity: cpR.mixtureValidity,
    };
  }

  private resolveLiquidFluid(
    input: FlatFluidInput,
    T: number,
    P: number,
    rich: boolean,
  ): ResolvedFluidProps | null {
    if (LiquidFluidResolve.hasComposition(input.composition)) return null;
    let compound;
    let label: string;
    try {
      ({ compound, label } = LiquidFluidResolve.compound(input.fluid, input.compoundId));
    } catch {
      return null;
    }
    LiquidFluidResolve.assertWindow(label, T, P);
    try {
      const props = this.compoundFluidProps.resolve(compound, T, P, true);
      return this.pack(props, rich);
    } catch {
      return null;
    }
  }

  private pack(
    props: FluidTransportScalars & Pick<ResolvedFluidProps, 'validity' | 'mixtureValidity'>,
    rich: boolean,
  ): ResolvedFluidProps {
    const scalars: FluidTransportScalars = {
      rho_kg_m3: props.rho_kg_m3,
      mu_Pa_s: props.mu_Pa_s,
      Cp_J_kgK: props.Cp_J_kgK,
      lambda: props.lambda,
      nu_m2s: props.nu_m2s,
    };
    if (!rich) return scalars;
    return { ...scalars, validity: props.validity, mixtureValidity: props.mixtureValidity };
  }

  private cpBySpecies(
    mole: Partial<Record<Species, number>>,
    T: number,
  ): Partial<Record<Species, number>> {
    return Object.fromEntries(
      (Object.keys(mole) as Species[]).map(sp => [sp, this.gasProps.cpSpecies(sp, T)]),
    ) as Partial<Record<Species, number>>;
  }
}
