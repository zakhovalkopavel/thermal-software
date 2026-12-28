import { ApiProperty } from '@nestjs/swagger';
import { RegimeHintDto } from '../../thermodynamics/dto/dimensionless/regime-hint.dto';
import { SolutionHtcPointDto } from './solution-htc-point.dto';

export class SolutionHtcResultDto {
  @ApiProperty({ type: SolutionHtcPointDto })
  primary!: SolutionHtcPointDto;

  @ApiProperty({ type: SolutionHtcPointDto, nullable: true })
  comparison!: SolutionHtcPointDto | null;

  @ApiProperty({ type: RegimeHintDto })
  regimeHint!: RegimeHintDto;
}
