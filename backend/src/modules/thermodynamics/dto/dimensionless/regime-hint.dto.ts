import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HtcHintRegime } from '../../enums/htc-hint-regime.enum';
import { BoilingCurvePointDto } from './boiling-curve-point.dto';

/** Advisory regime hint on an HTC pack. */
export class RegimeHintDto {
  @ApiProperty({ enum: HtcHintRegime, nullable: true })
  regime!: HtcHintRegime | null;

  @ApiPropertyOptional() boilingTemperature_K?: number;
  @ApiPropertyOptional() leidenfrostTemperature_K?: number;
  @ApiPropertyOptional({
    description: 'Wall temperature [K] at the critical heat flux, from the boiling curve when it can be formed.',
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
  @ApiPropertyOptional({
    type: BoilingCurvePointDto,
    description: 'Heat flux and coefficient of the boiling curve at the requested wall temperature.',
  })
  boilingCurve?: BoilingCurvePointDto;
  @ApiPropertyOptional() q_crit_W_m2?: number;
  @ApiPropertyOptional() q_min_W_m2?: number;
  @ApiPropertyOptional({ description: 'Method of q_crit_W_m2.' })
  q_crit_method?: string;
  @ApiPropertyOptional({ description: 'Method of criticalTemperature_K.' })
  criticalMethod?: string;
  @ApiPropertyOptional({ description: 'Method of leidenfrostTemperature_K.' })
  leidenfrostMethod?: string;
  @ApiPropertyOptional({ description: 'Method of q_min_W_m2.' })
  q_min_method?: string;

  @ApiProperty({ type: [String] })
  missingBoundaries!: string[];

  @ApiProperty({ type: [String] })
  notes!: string[];
}
