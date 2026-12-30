import { ApiProperty } from '@nestjs/swagger';
import { PhaseConstantsDto } from './phase-constants.dto';

export class CompoundPhaseConstantsDto {
  @ApiProperty({ description: 'Catalogue compound id', example: 'aniline' })
  id: string;

  @ApiProperty({ type: PhaseConstantsDto, description: 'Scalars of the compound itself (any state)' })
  common: PhaseConstantsDto;

  @ApiProperty({ type: PhaseConstantsDto, description: 'Scalars that describe the gas' })
  gas: PhaseConstantsDto;

  @ApiProperty({ type: PhaseConstantsDto, description: 'Scalars that describe the liquid' })
  liquid: PhaseConstantsDto;

  @ApiProperty({ type: PhaseConstantsDto, description: 'Scalars that describe the solid' })
  solid: PhaseConstantsDto;
}
