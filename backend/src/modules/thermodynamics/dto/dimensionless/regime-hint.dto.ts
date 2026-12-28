import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HtcHintRegime } from '../../enums/htc-hint-regime.enum';

/** Advisory regime hint on an HTC pack. */
export class RegimeHintDto {
  @ApiProperty({ enum: HtcHintRegime, nullable: true })
  regime!: HtcHintRegime | null;

  @ApiPropertyOptional() boilingTemperature_K?: number;
  @ApiPropertyOptional() leidenfrostTemperature_K?: number;
  @ApiPropertyOptional() q_crit_W_m2?: number;
  @ApiPropertyOptional() q_min_W_m2?: number;

  @ApiProperty({ type: [String] })
  missingBoundaries!: string[];

  @ApiProperty({ type: [String] })
  notes!: string[];
}
