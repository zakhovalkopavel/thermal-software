import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Superficial velocity range in which the bed is fluidized: U_mf < U < U_t. */
export class FluidizedBedLimitsDto {
  @ApiProperty({ description: 'Minimum fluidization velocity [m/s]', example: 0.68 })
  U_mf_m_s: number;

  @ApiProperty({ description: 'Terminal velocity [m/s]', example: 11.9 })
  U_t_m_s: number;

  @ApiPropertyOptional({
    description:
      'Flow velocity of the highest wall h [m/s], for the preferred or Auto correlation. '
      + 'When h stays flat up to U_t, the lowest velocity that reaches 99 % of the maximum.',
    example: 1.15,
  })
  U_hmax_m_s?: number;
}
