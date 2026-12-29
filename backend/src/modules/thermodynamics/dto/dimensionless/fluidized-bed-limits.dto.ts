import { ApiProperty } from '@nestjs/swagger';

/** Superficial velocity range in which the bed is fluidized: U_mf < U < U_t. */
export class FluidizedBedLimitsDto {
  @ApiProperty({ description: 'Minimum fluidization velocity [m/s]', example: 0.68 })
  U_mf_m_s: number;

  @ApiProperty({ description: 'Terminal velocity [m/s]', example: 11.9 })
  U_t_m_s: number;
}
