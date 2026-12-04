import { IsNumber, IsString, Min, MinLength } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class MetalRangeAverageQueryDto {
  @ApiProperty({
    description: 'Metal material identifier (poly grade or synthesized alloy id)',
    example: 'aisi_304',
  })
  @IsString()
  @MinLength(1)
  material: string;

  @ApiProperty({ description: 'Range start temperature [K]', example: 293.15, minimum: 1 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  T0_K: number;

  @ApiProperty({ description: 'Range end temperature [K]', example: 1123.15, minimum: 1 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  T1_K: number;
}
