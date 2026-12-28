import { ApiProperty } from '@nestjs/swagger';

/** One ranked applicable correlation on the HTC pack. */
export class RankedCorrelationDto {
  @ApiProperty() name!: string;
  @ApiProperty() rank!: number;
  @ApiProperty() rangeValid!: boolean;
  @ApiProperty() auto!: boolean;
}
