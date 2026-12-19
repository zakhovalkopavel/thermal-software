import { ApiProperty } from '@nestjs/swagger';
import { HeatTreatmentCatalogEntryDto } from './heat-treatment-catalog-entry.dto';

export class HeatTreatmentCatalogSummaryDto {
  @ApiProperty({ type: [HeatTreatmentCatalogEntryDto] })
  entries!: HeatTreatmentCatalogEntryDto[];

  @ApiProperty({ description: 'Count of promoted records (0 until data is wired)' })
  total!: number;
}
