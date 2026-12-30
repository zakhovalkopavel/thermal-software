import { ApiProperty } from '@nestjs/swagger';
import { CompoundPhase } from '../enums/compound-phase.enum';
import { PhasePropertyRowDto } from './phase-property-row.dto';

export class CompoundPhasePropertiesDto {
  @ApiProperty({ description: 'Catalogue compound id', example: 'aniline' })
  id: string;

  @ApiProperty({ enum: CompoundPhase })
  phase: CompoundPhase;

  @ApiProperty({ description: 'Pressure used for gas density and the phase window [Pa]' })
  P_Pa: number;

  @ApiProperty({ type: [PhasePropertyRowDto] })
  rows: PhasePropertyRowDto[];
}
