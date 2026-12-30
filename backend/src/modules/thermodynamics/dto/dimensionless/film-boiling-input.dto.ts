import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional } from 'class-validator';

/**
 * Optional film-boiling overrides. Water auto-fills missing fields from T_sat / P.
 */
export class FilmBoilingInputDto {
  @ApiPropertyOptional({
    description: 'Saturation temperature [K]. Default: boiling point at P, else T_fluid_K.',
    example: 373.15,
  })
  @IsOptional() @IsNumber()
  T_sat_K?: number;

  @ApiPropertyOptional({ description: 'Liquid density ρ_l [kg/m³]', example: 958 })
  @IsOptional() @IsNumber()
  rho_l?: number;

  @ApiPropertyOptional({ description: 'Vapour density ρ_v at T_film [kg/m³]', example: 0.4 })
  @IsOptional() @IsNumber()
  rho_v?: number;

  @ApiPropertyOptional({ description: 'Vapour dynamic viscosity μ_v [Pa·s]', example: 1.2e-5 })
  @IsOptional() @IsNumber()
  mu_v?: number;

  @ApiPropertyOptional({ description: 'Vapour thermal conductivity λ_v [W/(m·K)]', example: 0.025 })
  @IsOptional() @IsNumber()
  lambda_v?: number;

  @ApiPropertyOptional({ description: 'Vapour specific heat C_p,v [J/(kg·K)]', example: 2030 })
  @IsOptional() @IsNumber()
  Cp_v?: number;

  @ApiPropertyOptional({ description: 'Latent heat h_fg [J/kg]', example: 2.257e6 })
  @IsOptional() @IsNumber()
  h_fg?: number;

  @ApiPropertyOptional({ description: 'Surface emissivity for Bromley radiation. Omit to skip radiation.', example: 0.8 })
  @IsOptional() @IsNumber()
  emissivity?: number;

  @ApiPropertyOptional({ description: 'Surface tension σ [N/m]. Required for Berenson plate film boiling.', example: 0.059 })
  @IsOptional() @IsNumber()
  sigma?: number;
}
