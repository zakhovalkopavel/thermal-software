import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, Min } from 'class-validator';
import { RefractoryThermalMaterial } from '../../enums/refractory-thermal-material.enum';

export class RefractoryRangeAverageQueryDto {
  @ApiProperty({ enum: RefractoryThermalMaterial, example: RefractoryThermalMaterial.CHAMOTTE_SOLID })
  @IsEnum(RefractoryThermalMaterial)
  material: RefractoryThermalMaterial;

  @ApiProperty({ description: 'Range start temperature [K]', example: 293.15, minimum: 1 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  T0_K: number;

  @ApiProperty({ description: 'Range end temperature [K]', example: 1273.15, minimum: 1 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  T1_K: number;
}
