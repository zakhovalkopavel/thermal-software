import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RankedCorrelationDto } from '../../thermodynamics/dto/dimensionless/ranked-correlation.dto';
import { RegimeHintDto } from '../../thermodynamics/dto/dimensionless/regime-hint.dto';
import { SolutionHtcPointDto } from './solution-htc-point.dto';

export class SolutionHtcResultDto {
  @ApiProperty({ type: SolutionHtcPointDto })
  primary!: SolutionHtcPointDto;

  @ApiProperty({ type: SolutionHtcPointDto, nullable: true })
  comparison!: SolutionHtcPointDto | null;

  @ApiProperty({ type: RegimeHintDto })
  regimeHint!: RegimeHintDto;

  @ApiProperty({ type: [RankedCorrelationDto] })
  correlations!: RankedCorrelationDto[];

  @ApiPropertyOptional()
  allCorrelations?: Record<string, { Nu: number; rangeValid: boolean; warning?: string }>;
}
