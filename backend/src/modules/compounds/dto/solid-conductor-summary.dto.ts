import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TemperatureRangeDto } from '../../../common/thermal/dto/temperature-range.dto';

export class SolidConductorSummaryDto {
  @ApiProperty({ description: 'Catalogue compound id' })
  compoundId: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ description: 'Display formula' })
  formula: string;

  @ApiProperty({ description: 'Compound-data group (element symbol or family)' })
  group: string;

  @ApiProperty({
    description: 'True when the formula is a single element (pure metal / elemental solid)',
  })
  elemental: boolean;

  @ApiProperty({
    description:
      'True when solid λ, ρ, and Cp are published so thermal diffusivity a = λ/(ρ·Cp) can be computed',
  })
  canComputeDiffusivity: boolean;

  @ApiPropertyOptional({
    type: TemperatureRangeDto,
    description: 'Published solid-λ temperature window [K]',
  })
  lambdaRange_K?: TemperatureRangeDto;
}
