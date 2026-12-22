import { ApiProperty } from '@nestjs/swagger';
import { SolutionHtcPointDto } from './solution-htc-point.dto';

export class SolutionHtcResultDto {
  @ApiProperty({ type: SolutionHtcPointDto })
  primary!: SolutionHtcPointDto;

  @ApiProperty({ type: SolutionHtcPointDto, nullable: true })
  comparison!: SolutionHtcPointDto | null;
}
