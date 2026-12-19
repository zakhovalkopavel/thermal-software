import { ApiProperty } from '@nestjs/swagger';

/**
 * Catalogue row for one selectable aqueous salt.
 */
export class SolutionSaltSummaryDto {
  @ApiProperty({ example: 'NaCl' })
  formula!: string;

  @ApiProperty({ example: 'sodium chloride' })
  name!: string;

  @ApiProperty({ description: 'True when solution-data stores at least one measured property.' })
  hasMeasured!: boolean;

  @ApiProperty({ type: [String], example: ['laliberte-2009', 'zemaitis-1986'] })
  models!: string[];

  @ApiProperty({ type: [String], example: ['density', 'thermalConductivity'] })
  properties!: string[];
}
