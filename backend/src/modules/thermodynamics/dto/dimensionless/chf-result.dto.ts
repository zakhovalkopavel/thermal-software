import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Pool-boiling CHF and minimum heat flux. */
export class ChfResultDto {
  @ApiProperty({ description: 'Saturated CHF q_crit,sat [W/m²]' })
  q_crit_sat_W_m2: number;

  @ApiProperty({ description: 'CHF after Ivey–Morris subcooling [W/m²]. The ratio to saturated CHF is limited to 2.5 except for pure water.' })
  q_crit_W_m2: number;

  @ApiProperty({ description: 'Minimum film-boiling heat flux q_min [W/m²]' })
  q_min_W_m2: number;

  @ApiProperty({ description: 'Lienhard–Dhir K used for the saturated CHF' })
  K: number;

  @ApiPropertyOptional({ description: 'Validity warning, if any' })
  warning?: string;
}
