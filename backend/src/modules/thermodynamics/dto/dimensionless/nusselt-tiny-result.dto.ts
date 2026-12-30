import { ApiProperty } from '@nestjs/swagger';
import { CorrelationName } from '../../enums/correlation-name.enum';

/** Tiny Nusselt response: selected Nu and correlation only. */
export class NusseltTinyResultDto {
  @ApiProperty({ description: 'Nusselt number from the selected correlation' })
  Nu: number;

  @ApiProperty({ enum: CorrelationName, description: 'Selected Nusselt correlation' })
  correlation: CorrelationName;
}
