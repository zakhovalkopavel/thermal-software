import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional } from 'class-validator';

/**
 * Optional condensation film-property overrides on a dimensionless / HTC request.
 *
 * Missing fields are filled by water auto-resolution when the fluid is water;
 * otherwise every required film property must be supplied here.
 */
export class CondensationFilmInputDto {
  @ApiPropertyOptional({
    description:
      'Saturation temperature [K]. Default: `T_fluid_K`. Must exceed `T_surface_K`.',
    minimum: 1,
    example: 373.15,
  })
  @IsOptional() @IsNumber()
  T_sat_K?: number;

  @ApiPropertyOptional({ description: 'Liquid density ρ_l [kg/m³]', example: 958 })
  @IsOptional() @IsNumber()
  rho_l?: number;

  @ApiPropertyOptional({ description: 'Vapour density ρ_v [kg/m³]', example: 0.6 })
  @IsOptional() @IsNumber()
  rho_v?: number;

  @ApiPropertyOptional({ description: 'Liquid dynamic viscosity μ_l [Pa·s]', example: 2.8e-4 })
  @IsOptional() @IsNumber()
  mu_l?: number;

  @ApiPropertyOptional({ description: 'Liquid thermal conductivity λ_l [W/(m·K)]', example: 0.68 })
  @IsOptional() @IsNumber()
  lambda_l?: number;

  @ApiPropertyOptional({ description: 'Liquid specific heat C_{p,l} [J/(kg·K)]', example: 4217 })
  @IsOptional() @IsNumber()
  Cp_l?: number;

  @ApiPropertyOptional({ description: 'Latent heat of vaporization h_fg [J/kg]', example: 2.257e6 })
  @IsOptional() @IsNumber()
  h_fg?: number;
}
