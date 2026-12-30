import { ApiProperty } from '@nestjs/swagger';

/** Tiny HTC response: convective coefficient only. */
export class HtcTinyResultDto {
  @ApiProperty({ description: 'Convective heat transfer coefficient [W/(m²·K)]' })
  h_W_m2K: number;
}
