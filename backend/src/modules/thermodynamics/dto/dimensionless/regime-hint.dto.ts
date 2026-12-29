import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HtcHintRegime } from '../../enums/htc-hint-regime.enum';

/** Advisory regime hint on an HTC pack. */
export class RegimeHintDto {
  @ApiProperty({ enum: HtcHintRegime, nullable: true })
  regime!: HtcHintRegime | null;

  @ApiPropertyOptional() boilingTemperature_K?: number;
  @ApiPropertyOptional() leidenfrostTemperature_K?: number;
  @ApiPropertyOptional({
    description: 'Wall temperature [K] where Auto Rohsenow flux equals the critical heat flux.',
  })
  criticalTemperature_K?: number;
  @ApiPropertyOptional({
    description: 'Kobasko T_II [K]: nucleate heat flux equals convective heat flux.',
  })
  nucleateMinimumTemperature_K?: number;
  @ApiPropertyOptional({
    description: 'Kobasko T_I [K]: start of self-regulated nucleate boiling.',
  })
  nucleateMaximumTemperature_K?: number;
  @ApiPropertyOptional() q_crit_W_m2?: number;
  @ApiPropertyOptional() q_min_W_m2?: number;

  @ApiProperty({ type: [String] })
  missingBoundaries!: string[];

  @ApiProperty({ type: [String] })
  notes!: string[];
}
