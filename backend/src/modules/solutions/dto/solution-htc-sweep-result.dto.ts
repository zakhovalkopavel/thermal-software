import { ApiProperty } from '@nestjs/swagger';
import { SolutionSweepAxis } from '../enums/solution-sweep-axis.enum';
import { SolutionHtcPointDto } from './solution-htc-point.dto';

export class SolutionHtcSweepResultDto {
  @ApiProperty({ enum: SolutionSweepAxis })
  axis!: SolutionSweepAxis;

  @ApiProperty({ type: [SolutionHtcPointDto] })
  primary!: SolutionHtcPointDto[];

  @ApiProperty({ type: [SolutionHtcPointDto], nullable: true })
  comparison!: SolutionHtcPointDto[] | null;
}
