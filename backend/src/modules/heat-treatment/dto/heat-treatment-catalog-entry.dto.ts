import { ApiProperty } from '@nestjs/swagger';

export class HeatTreatmentCatalogEntryDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  kind!: string;

  @ApiProperty()
  label!: string;

  @ApiProperty()
  path!: string;
}
