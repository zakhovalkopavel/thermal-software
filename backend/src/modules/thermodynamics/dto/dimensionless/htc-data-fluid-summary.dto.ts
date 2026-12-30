import { ApiProperty } from '@nestjs/swagger';

/** One liquid with measured heat-transfer data. */
export class HtcDataFluidSummaryDto {
  @ApiProperty({ example: 'water' })
  compoundId!: string;

  @ApiProperty({ example: 'water' })
  name!: string;

  @ApiProperty({ example: 'H2O' })
  formula!: string;

  @ApiProperty({ example: 'H2O' })
  displayFormula!: string;

  @ApiProperty({ example: '7732-18-5', nullable: true, type: String })
  cas!: string | null;

  @ApiProperty({
    description: 'Number of sets by kind: boiling-curve, critical-flux, minimum-film, nucleate',
    example: { 'boiling-curve': 28, 'minimum-film': 18 },
    additionalProperties: { type: 'number' },
  })
  sets!: Record<string, number>;

  @ApiProperty({ example: 2066 })
  points!: number;
}
