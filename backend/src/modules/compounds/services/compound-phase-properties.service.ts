import { Injectable, NotFoundException } from '@nestjs/common';
import {
  CompoundGasBounds,
  CompoundLiquidBounds,
  CompoundPhaseConstants,
  CompoundSolidBounds,
  STANDARD_CONDITIONS,
} from '../../../common/thermal';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import type { EvaluationResult } from '../../../common/thermal/types';
import type { CompoundValue } from '../../../common/thermal/types/compound-value.type';
import {
  CompoundLiquidValue,
  CompoundValueBuilder,
} from '../../../common/thermal/utils/compound-data';
import type { PhaseConstants } from '../../../common/thermal/utils/compound-data';
import { CompoundPropertyResolver } from '../../../common/thermal/utils/compound-properties/compound-property-resolver';
import { CompoundFluidPropsService } from '../../thermodynamics/services/compound-fluid-props.service';
import { CompoundPhaseConstantsDto } from '../dto/compound-phase-constants.dto';
import { CompoundPhasePropertiesInputDto } from '../dto/compound-phase-properties-input.dto';
import { CompoundPhasePropertiesDto } from '../dto/compound-phase-properties.dto';
import { PhasePropertyRowDto } from '../dto/phase-property-row.dto';
import { CompoundPhase } from '../enums/compound-phase.enum';

/**
 * Every published property of a compound that is valid for one state.
 * A value is returned only inside the state's temperature window and the range of its correlation;
 * nothing is clamped, extrapolated or taken from another state.
 */
@Injectable()
export class CompoundPhasePropertiesService {
  constructor(private readonly fluidProps: CompoundFluidPropsService) {}

  /** T-independent scalars, split into those of the compound and those of each state. */
  constants(id: string): CompoundPhaseConstantsDto {
    try {
      return CompoundPhaseConstants.forCompound(id);
    } catch (error) {
      throw new NotFoundException((error as Error).message);
    }
  }

  /** T-dependent properties of the requested state, one row per temperature. */
  properties(id: string, dto: CompoundPhasePropertiesInputDto): CompoundPhasePropertiesDto {
    const P_Pa = dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA;
    const constants = this.constants(id);
    const compound = this.compoundOf(constants.id, dto.phase);
    const window = this.windowOf(constants.id, dto.phase, P_Pa);
    const rows = dto.temperatures_K.map((T_K): PhasePropertyRowDto => {
      if (!compound || !window || T_K < window.min || T_K > window.max) return { T_K };
      return this.defined({
        T_K,
        ...this.stateValues(compound, constants[dto.phase], dto.phase, T_K, P_Pa),
        ...this.thermochemistry(compound, constants[dto.phase], T_K),
      });
    });
    return { id: constants.id, phase: dto.phase, P_Pa, rows };
  }

  private stateValues(
    compound: CompoundValue,
    constants: PhaseConstants,
    phase: CompoundPhase,
    T_K: number,
    P_Pa: number,
  ): Partial<PhasePropertyRowDto> {
    if (phase === CompoundPhase.Gas) return this.gas(compound, T_K, P_Pa);
    if (phase === CompoundPhase.Liquid) return this.liquid(compound, T_K);
    return this.solid(compound, constants, T_K);
  }

  private gas(compound: CompoundValue, T_K: number, P_Pa: number): Partial<PhasePropertyRowDto> {
    const props = this.fluidProps.resolvePublishedGas(compound, T_K, P_Pa);
    const Cp = this.valid({ value: props.Cp_J_kgK, validity: props.cpValidity });
    const Cv = Cp === undefined
      ? undefined
      : Cp - PHYSICAL_CONSTANTS.GAS_CONSTANT_J_MOLK / props.M;
    return {
      Cv_J_kgK: Cv,
      gamma: Cp === undefined || Cv === undefined ? undefined : Cp / Cv,
      ...this.transport(
        Cp,
        this.valid({ value: props.mu_Pa_s, validity: props.muValidity }),
        this.valid({ value: props.lambda, validity: props.lambdaValidity }),
        Number.isFinite(props.rho_kg_m3) ? props.rho_kg_m3 : undefined,
      ),
    };
  }

  private liquid(compound: CompoundValue, T_K: number): Partial<PhasePropertyRowDto> {
    const resolver = new CompoundPropertyResolver(compound);
    return {
      ...this.transport(
        this.massHeatCapacity(compound, T_K),
        this.valid(resolver.viscosityResult(T_K)),
        this.valid(resolver.thermalConductivityResult(T_K)),
        this.valid(resolver.densityResult(T_K)),
      ),
      sigma_N_m: this.valid(resolver.surfaceTensionResult(T_K)),
      enthalpyVaporization_J_mol: this.valid(resolver.enthalpyVaporizationResult(T_K)),
      vaporPressure_Pa: this.valid(resolver.vaporPressureResult(T_K)),
      waterSolubility: this.valid(resolver.waterSolubilityResult(T_K)),
    };
  }

  /** ρ of a solid is one room-temperature scalar: it feeds the diffusivity but is not a row value. */
  private solid(
    compound: CompoundValue,
    constants: PhaseConstants,
    T_K: number,
  ): Partial<PhasePropertyRowDto> {
    const Cp = this.massHeatCapacity(compound, T_K);
    const lambda = this.valid(new CompoundPropertyResolver(compound).thermalConductivityResult(T_K));
    return {
      Cp_J_kgK: Cp,
      lambda_WmK: lambda,
      a_m2s: this.diffusivity(lambda, constants.density298_kg_m3, Cp),
    };
  }

  private transport(
    Cp: number | undefined,
    mu: number | undefined,
    lambda: number | undefined,
    rho: number | undefined,
  ): Partial<PhasePropertyRowDto> {
    return {
      Cp_J_kgK: Cp,
      rho_kg_m3: rho,
      mu_Pa_s: mu,
      nu_m2s: mu === undefined || rho === undefined ? undefined : mu / rho,
      lambda_WmK: lambda,
      a_m2s: this.diffusivity(lambda, rho, Cp),
      Pr: Cp === undefined || mu === undefined || lambda === undefined
        ? undefined
        : (mu * Cp) / lambda,
    };
  }

  private diffusivity(
    lambda: number | undefined,
    rho: number | undefined,
    Cp: number | undefined,
  ): number | undefined {
    if (lambda === undefined || rho === undefined || Cp === undefined) return undefined;
    return lambda / (rho * Cp);
  }

  /**
   * H, S, G from NASA data of this state, else from its own ΔHf°298 + S°298 + ∫Cp dT. The integral
   * starts at 298.15 K, so the Cp correlation has to be valid there as well as at T.
   */
  private thermochemistry(
    compound: CompoundValue,
    constants: PhaseConstants,
    T_K: number,
  ): Partial<PhasePropertyRowDto> {
    const ownState: CompoundValue = {
      ...compound,
      enthalpyFormation298: constants.enthalpyFormation298_J_mol,
      entropy298: constants.entropy298_J_molK,
    };
    const T0 = STANDARD_CONDITIONS.THERMOCHEMICAL_REFERENCE_TEMPERATURE_K;
    const hasNasa = Boolean(compound.nasa7Key) || Boolean(compound.nasa9Key);
    if (!hasNasa && this.massHeatCapacity(compound, T0) === undefined) return {};
    const resolver = new CompoundPropertyResolver(ownState);
    return {
      H_J_mol: this.valid(resolver.enthalpyResult(T_K)),
      S_J_molK: this.valid(resolver.entropyResult(T_K)),
      G_J_mol: this.valid(resolver.gibbsEnergyResult(T_K)),
    };
  }

  private massHeatCapacity(compound: CompoundValue, T_K: number): number | undefined {
    const published = Boolean(compound.heatCapacity?.values.length)
      || Boolean(compound.nasa7Key)
      || Boolean(compound.nasa9Key);
    if (!published) return undefined;
    const molar = this.valid(new CompoundPropertyResolver(compound).heatCapacityResult(T_K));
    return molar === undefined ? undefined : molar / compound.Mr;
  }

  /** A finite value that was evaluated at T itself (not clamped to a limit or extrapolated). */
  private valid(result: EvaluationResult): number | undefined {
    return Number.isFinite(result.value) && result.validity.action === 'none'
      ? result.value
      : undefined;
  }

  /** The compound with the data of this state only; undefined when no equation is published. */
  private compoundOf(id: string, phase: CompoundPhase): CompoundValue | undefined {
    try {
      if (phase === CompoundPhase.Gas) return CompoundValueBuilder.fromId(id);
      if (phase === CompoundPhase.Liquid) return CompoundLiquidValue.forTransport(id);
      return CompoundValueBuilder.forSolid(id);
    } catch {
      return undefined;
    }
  }

  /** Temperature window of the state at P; undefined when the state cannot be calculated. */
  private windowOf(
    id: string,
    phase: CompoundPhase,
    P_Pa: number,
  ): { min: number; max: number } | undefined {
    const bounds = phase === CompoundPhase.Gas
      ? CompoundGasBounds.forCompound(id, P_Pa)
      : phase === CompoundPhase.Liquid
        ? CompoundLiquidBounds.forCompound(id, P_Pa)
        : CompoundSolidBounds.forCompound(id);
    if (!bounds.capable) return undefined;
    return { min: bounds.Tmin_K ?? 0, max: bounds.Tmax_K ?? Number.POSITIVE_INFINITY };
  }

  private defined(row: PhasePropertyRowDto): PhasePropertyRowDto {
    return Object.fromEntries(
      Object.entries(row).filter(([, value]) => value !== undefined),
    ) as unknown as PhasePropertyRowDto;
  }
}
