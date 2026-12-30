import { ApiProperty } from '@nestjs/swagger';
import { SolutionHtcSweepAxis } from '../enums/solution-htc-sweep-axis.enum';
import { SolutionHtcPointDto } from './solution-htc-point.dto';

export class SolutionHtcSweepResultDto {
  @ApiProperty({ enum: SolutionHtcSweepAxis })
  axis!: SolutionHtcSweepAxis;

  @ApiProperty({ type: [SolutionHtcPointDto] })
  primary!: SolutionHtcPointDto[];

  @ApiProperty({ type: [SolutionHtcPointDto], nullable: true })
  comparison!: SolutionHtcPointDto[] | null;
}
