import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SolutionHtcNucleateDto {
  @ApiProperty({ nullable: true, type: Number })
  alpha_W_m2K!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  Nu!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  capillaryLength_m!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  duration_s!: number | null;

  @ApiPropertyOptional()
  correlation?: string;

  @ApiPropertyOptional()
  message?: string;
}
