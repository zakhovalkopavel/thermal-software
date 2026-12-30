import { ApiProperty } from '@nestjs/swagger';

/** Tiny recuperator HTC response: overall coefficient only. */
export class RecuperatorHtcTinyResultDto {
  @ApiProperty({ description: 'Overall recuperator HTC [W/(m²·K)]' })
  alphaOverall_Wm2K: number;
}
