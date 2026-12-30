import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FluidizedBedRegime } from '../../enums/fluidized-bed-regime.enum';

/** Nested fluidized-bed pack on `DimensionlessResultDto`. */
export class FluidizedBedResultDto {
  @ApiProperty({ description: 'Minimum fluidization velocity [m/s]' })
  U_mf_m_s: number;

  @ApiProperty({ description: 'Terminal velocity [m/s]' })
  U_t_m_s: number;

  @ApiProperty({ description: 'True when U_mf was supplied by the caller' })
  U_mf_supplied: boolean;

  @ApiProperty({ description: 'Bed voidage ψ at the stated velocity' })
  voidage: number;

  @ApiProperty({ description: 'Wall-to-bed coefficient [W/(m²·K)]' })
  h_wall_W_m2K: number;

  @ApiProperty({ description: 'Fluid-to-particle coefficient [W/(m²·K)]' })
  h_particle_W_m2K: number;

  @ApiProperty({ enum: FluidizedBedRegime })
  regime: FluidizedBedRegime;

  @ApiPropertyOptional({ description: 'Present when M5 radiation α_R was omitted' })
  radiationSkippedReason?: string;

  @ApiPropertyOptional({ description: 'Present when d < 40 µm' })
  finePowderWarning?: string;
}
