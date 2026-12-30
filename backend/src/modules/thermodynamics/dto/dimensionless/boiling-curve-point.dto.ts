import { ApiProperty } from '@nestjs/swagger';
import { BoilingCurveRegime } from '../../enums/boiling-curve-regime.enum';

/** One calculated wall state on the boiling curve. */
export class BoilingCurvePointDto {
  @ApiProperty({ description: 'Wall temperature [K].' })
  T_wall_K: number;

  @ApiProperty({ description: 'Heat flux [W/m²].' })
  q_W_m2: number;

  @ApiProperty({ description: 'Heat-transfer coefficient on wall minus bath [W/(m²·K)].' })
  h_W_m2K: number;

  @ApiProperty({ enum: BoilingCurveRegime })
  regime: BoilingCurveRegime;
}
