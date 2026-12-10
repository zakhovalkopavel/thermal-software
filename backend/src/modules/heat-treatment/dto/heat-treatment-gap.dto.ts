import { ApiProperty } from '@nestjs/swagger';
import { HeatTreatmentGapPriority } from '../enums/heat-treatment-gap-priority.enum';

export class HeatTreatmentGapDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  whyItMatters!: string;

  @ApiProperty()
  closingAction!: string;

  @ApiProperty({ enum: HeatTreatmentGapPriority })
  priority!: HeatTreatmentGapPriority;

  @ApiProperty({ enum: ['open', 'partial', 'closed'] })
  status!: 'open' | 'partial' | 'closed';
}
