import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsObject } from 'class-validator';
import { CondensationFilmProps } from '../../types/condensation-film-props.type';
import { PoolBoilingProps } from '../../types/pool-boiling-props.type';
import { FilmBoilingProps } from '../../types/film-boiling-props.type';
import { FlowBoilingProps } from '../../types/flow-boiling-props.type';
import { FluidizedBedProps } from '../../types/fluidized-bed-props.type';

/**
 * Resolved dimensionless properties — output of DimensionlessCalculationService.resolveDimensionlessProperties().
 *
 * Core Mode-B fields are mandatory. `condensationFilm` is set only for condensation geometries.
 * `poolBoiling` / `filmBoiling` are set only for the matching boiling geometries.
 *
 * Units:
 *   Re     — dimensionless
 *   Pr     — dimensionless
 *   Gr     — dimensionless
 *   Ra     — dimensionless (= Gr · Pr)
 *   lambda — W/(m·K)   thermal conductivity (λ_l for condensation)
 *   mu_f   — Pa·s      dynamic viscosity at bulk temperature
 *   nu_f   — m²/s      kinematic viscosity = mu_f / rho (required by rotating-surface correlations)
 */
export class ResolvedDimensionlessPropsDto {
  @ApiProperty({ description: 'Reynolds number — 0 when w_m_s = 0 (natural convection)' })
  @IsNumber() Re: number;

  @ApiProperty({ description: 'Prandtl number' })
  @IsNumber() Pr: number;

  @ApiProperty({ description: 'Grashof number — 0 when T_surface_K is not supplied' })
  @IsNumber() Gr: number;

  @ApiProperty({ description: 'Rayleigh number = Gr · Pr' })
  @IsNumber() Ra: number;

  @ApiProperty({ description: 'Thermal conductivity λ [W/(m·K)]' })
  @IsNumber() lambda: number;

  @ApiProperty({ description: 'Dynamic viscosity μ at bulk temperature [Pa·s]' })
  @IsNumber() mu_f: number;

  @ApiProperty({ description: 'Kinematic viscosity ν = μ/ρ at bulk temperature [m²/s]' })
  @IsNumber() nu_f: number;

  @ApiPropertyOptional({ description: 'Prandtl number at T_surface_K. Absent when the wall temperature is missing.' })
  @IsOptional() @IsNumber()
  Pr_s?: number;

  @ApiPropertyOptional({ description: 'Dynamic viscosity μ at T_surface_K [Pa·s]. Absent when the wall temperature is missing.' })
  @IsOptional() @IsNumber()
  mu_s?: number;

  @ApiPropertyOptional({
    description: 'Resolved condensation film props (condensation_* geometries only)',
  })
  @IsOptional() @IsObject()
  condensationFilm?: CondensationFilmProps;

  @ApiPropertyOptional({
    description: 'Resolved nucleate pool-boiling props (pool_boiling only)',
  })
  @IsOptional() @IsObject()
  poolBoiling?: PoolBoilingProps;

  @ApiPropertyOptional({
    description: 'Resolved film-boiling props (film_boiling_* only)',
  })
  @IsOptional() @IsObject()
  filmBoiling?: FilmBoilingProps;

  @ApiPropertyOptional({ description: 'Resolved flow-boiling props (flow_boiling_in_tube only)' })
  @IsOptional() @IsObject()
  flowBoiling?: FlowBoilingProps;

  @ApiPropertyOptional({ description: 'Resolved fluidized-bed props (fluidized_bed only)' })
  @IsOptional() @IsObject()
  fluidizedBed?: FluidizedBedProps;
}
