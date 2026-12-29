import { BadRequestException, Injectable } from '@nestjs/common';
import { DimensionlessNumbersService } from './dimensionless-numbers.service';
import { DimensionlessPropsService } from './dimensionless-props.service';
import { FluidResolveService } from './fluid-resolve.service';
import { NusseltCompareService } from './nusselt-compare.service';
import { PoolBoilingRangeService } from './pool-boiling-range.service';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { DimensionlessResultDto } from '../dto/dimensionless/dimensionless-result.dto';
import { ResolvedDimensionlessPropsDto } from '../dto/dimensionless/resolved-dimensionless-props.dto';
import { ScalarDimensionlessResultDto } from '../dto/dimensionless/scalar-dimensionless-result.dto';
import { NusseltTinyResultDto } from '../dto/dimensionless/nusselt-tiny-result.dto';
import { HtcTinyResultDto } from '../dto/dimensionless/htc-tiny-result.dto';
import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { GrashofInputDto } from '../dto/dimensionless/grashof-input.dto';
import { RayleighInputDto } from '../dto/dimensionless/rayleigh-input.dto';
import { ReynoldsInputDto } from '../dto/dimensionless/reynolds-input.dto';
import { PrandtlInputDto } from '../dto/dimensionless/prandtl-input.dto';
import { FlatFluidInput } from '../types/flat-fluid-input.type';
import { ResolvedFluidProps } from '../types/resolved-fluid-props.type';
import { ObjectFormGeometry } from '../utils/object-form-geometry';

/**
 * Orchestrates dimensionless and HTC API packs.
 * Tiny cores return one asked quantity; rich packs keep Re/Pr/Gr/Ra and validity.
 */
@Injectable()
export class DimensionlessCalculationService {
  constructor(
    private readonly numbers: DimensionlessNumbersService,
    private readonly props: DimensionlessPropsService,
    private readonly fluidResolve: FluidResolveService,
    private readonly compare: NusseltCompareService,
    private readonly poolRange: PoolBoilingRangeService,
  ) {}

  reynolds(dto: ReynoldsInputDto): ScalarDimensionlessResultDto {
    const T = dto.T_fluid_K ?? STANDARD_CONDITIONS.TEMPERATURE_K;
    const fluid = this.resolveFluid({
      fluid: dto.fluid,
      compoundId: dto.compoundId,
      composition: dto.composition,
      T_fluid_K: T,
      P_Pa: dto.P_Pa,
      phase: dto.phase,
    });
    if (!fluid)
      throw new Error('Could not resolve fluid properties — supply fluid name, compoundId, or composition + T_fluid_K');
    const L = this.numbers.characteristicLength(dto.geometry, dto.dimensions);
    return {
      value: this.numbers.reynolds(fluid.rho_kg_m3, dto.w_m_s, L, fluid.mu_Pa_s),
      symbol: 'Re', L_m: L,
      resolvedFluid: fluid,
    };
  }

  prandtl(dto: PrandtlInputDto): ScalarDimensionlessResultDto {
    const fluid = this.resolveFluid({
      fluid: dto.fluid,
      compoundId: dto.compoundId,
      composition: dto.composition,
      T_fluid_K: dto.T_fluid_K,
      P_Pa: dto.P_Pa,
      phase: dto.phase,
    });
    if (!fluid)
      throw new Error('Could not resolve fluid properties — supply fluid name or composition + T_fluid_K');
    return {
      value: this.numbers.prandtl(fluid.mu_Pa_s, fluid.Cp_J_kgK, fluid.lambda),
      symbol: 'Pr', L_m: 0,
      resolvedFluid: fluid,
    };
  }

  grashof(dto: GrashofInputDto): ScalarDimensionlessResultDto {
    const T = dto.T_fluid_K ?? dto.T_cold_K;
    const fluid = this.resolveFluid({
      fluid: dto.fluid,
      compoundId: dto.compoundId,
      composition: dto.composition,
      T_fluid_K: T,
      P_Pa: dto.P_Pa,
      phase: dto.phase,
    });
    if (!fluid)
      throw new Error('Could not resolve fluid properties — supply fluid name, compoundId, or composition + T_fluid_K');
    const L = this.numbers.characteristicLength(dto.geometry, dto.dimensions);
    return {
      value: this.props.grashof(
        { ...dto, T_fluid_K: T }, dto.T_hot_K, dto.T_cold_K, L, fluid.nu_m2s, dto.g_m_s2, true,
        (input) => this.fluidResolve.scalars(input),
      ),
      symbol: 'Gr', L_m: L,
      resolvedFluid: fluid,
    };
  }

  rayleigh(dto: RayleighInputDto): ScalarDimensionlessResultDto {
    const T = dto.T_fluid_K ?? dto.T_cold_K;
    const fluid = this.resolveFluid({
      fluid: dto.fluid,
      compoundId: dto.compoundId,
      composition: dto.composition,
      T_fluid_K: T,
      P_Pa: dto.P_Pa,
      phase: dto.phase,
    });
    if (!fluid)
      throw new Error('Could not resolve fluid properties — supply fluid name, compoundId, or composition + T_fluid_K');
    const Pr = this.numbers.prandtl(fluid.mu_Pa_s, fluid.Cp_J_kgK, fluid.lambda);
    const L  = this.numbers.characteristicLength(dto.geometry, dto.dimensions);
    const Gr = this.props.grashof(
      { ...dto, T_fluid_K: T }, dto.T_hot_K, dto.T_cold_K, L, fluid.nu_m2s, dto.g_m_s2, true,
      (input) => this.fluidResolve.scalars(input),
    );
    return {
      value: Gr * Pr,
      symbol: 'Ra', L_m: L,
      resolvedFluid: fluid,
    };
  }

  /** Rich pack for `POST /thermodynamics/dimensionless`. */
  nusselt(dto: DimensionlessInputDto): DimensionlessResultDto {
    if (dto.compareAll) return this.compare.nusseltCompare(dto);
    const form = this.resolveForm(dto);
    const result = this.numbers.nusselt(form.dto, form.resolved);
    const { Re, Pr, Gr, Ra } = form.resolved;
    return this.poolRange.apply(form.dto, { Re, Pr, Gr, Ra, ...result });
  }

  /** Tiny Nusselt: selected Nu and correlation. compareAll uses the compare provider. */
  nusseltTiny(dto: DimensionlessInputDto): NusseltTinyResultDto | DimensionlessResultDto {
    if (dto.compareAll) return this.compare.nusseltCompare(dto);
    const form = this.resolveForm(dto);
    const result = this.numbers.nusselt(form.dto, form.resolved);
    return { Nu: result.Nu, correlation: result.correlation };
  }

  /** Tiny HTC: convective coefficient only. */
  htc(dto: DimensionlessInputDto): HtcTinyResultDto {
    const form = this.resolveForm(dto);
    const result = this.numbers.nusselt(form.dto, form.resolved);
    if (result.h_W_m2K == null || !Number.isFinite(result.h_W_m2K)) {
      throw new BadRequestException('Heat transfer coefficient is not defined for this input');
    }
    return { h_W_m2K: result.h_W_m2K };
  }

  resolveFluid(input: FlatFluidInput): ResolvedFluidProps | null {
    return this.fluidResolve.rich(input);
  }

  resolveDimensionlessProperties(dto: DimensionlessInputDto): ResolvedDimensionlessPropsDto {
    return this.props.resolve(dto, (input) => this.fluidResolve.scalars(input));
  }

  /** Object form mapped from velocity, then from Gr/Re² after the first resolve. */
  private resolveForm(dto: DimensionlessInputDto): {
    dto: DimensionlessInputDto;
    resolved: ResolvedDimensionlessPropsDto;
  } {
    let form = ObjectFormGeometry.fromVelocity(dto);
    let resolved = this.resolveDimensionlessProperties(form);
    if (!dto.forceRegime) {
      const refined = ObjectFormGeometry.fromBuoyancy(dto, resolved.Re, resolved.Gr);
      if (refined.geometry !== form.geometry) {
        form = refined;
        resolved = this.resolveDimensionlessProperties(form);
      }
    }
    return { dto: form, resolved };
  }
}
