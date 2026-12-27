import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional } from 'class-validator';

/** Optional saturation-property overrides for the CHF calculator. */
export class ChfOverridesDto {
  @ApiPropertyOptional({ description: 'Liquid density ρ_l [kg/m³]' })
  @IsOptional() @IsNumber()
  rho_l?: number;

  @ApiPropertyOptional({ description: 'Vapour density ρ_v [kg/m³]' })
  @IsOptional() @IsNumber()
  rho_v?: number;

  @ApiPropertyOptional({ description: 'Liquid viscosity μ_l [Pa·s]' })
  @IsOptional() @IsNumber()
  mu_l?: number;

  @ApiPropertyOptional({ description: 'Liquid heat capacity C_p,l [J/(kg·K)]' })
  @IsOptional() @IsNumber()
  Cp_l?: number;

  @ApiPropertyOptional({ description: 'Surface tension σ [N/m]' })
  @IsOptional() @IsNumber()
  sigma?: number;

  @ApiPropertyOptional({ description: 'Latent heat h_fg [J/kg]' })
  @IsOptional() @IsNumber()
  h_fg?: number;
}
