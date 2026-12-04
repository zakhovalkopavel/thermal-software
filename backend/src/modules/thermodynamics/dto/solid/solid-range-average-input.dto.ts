import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, Min, MinLength } from 'class-validator';

export class SolidRangeAverageInputDto {
  @ApiProperty({ description: 'Catalogue compound id', example: 'aluminum' })
  @IsString()
  @MinLength(1)
  compoundId: string;

  @ApiProperty({ description: 'Range start temperature [K]', example: 293.15, minimum: 1 })
  @IsNumber()
  @Min(1)
  T0_K: number;

  @ApiProperty({ description: 'Range end temperature [K]', example: 1123.15, minimum: 1 })
  @IsNumber()
  @Min(1)
  T1_K: number;
}
