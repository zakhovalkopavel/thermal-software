import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Boiling-start, peak-flux or film-boiling-minimum point of the curve. */
export class BoilingCurveAnchorDto {
  @ApiProperty({ description: 'Wall temperature [K].' })
  T_wall_K: number;

  @ApiProperty({ description: 'Wall superheat above saturation [K].' })
  deltaT_K: number;

  @ApiProperty({ description: 'Heat flux [W/m²].' })
  q_W_m2: number;

  @ApiProperty({ description: 'Heat-transfer coefficient on wall minus bath [W/(m²·K)].' })
  h_W_m2K: number;

  @ApiProperty({ description: 'Method that gave the superheat.' })
  method: string;

  @ApiPropertyOptional({ description: 'Method that gave the heat flux. Absent at the start of boiling.' })
  fluxMethod?: string;
}
