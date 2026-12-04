import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, Min } from 'class-validator';

export class SolidPropertyInputDto {
  @ApiProperty({
    description: 'Catalogue compound id (GET /compounds/search) with solid Cp or condensed NASA keys',
    example: 'potassium_chloride',
  })
  @IsString()
  compoundId: string;

  @ApiProperty({ description: 'Solid temperature [K]', example: 500 })
  @IsNumber()
  @Min(1e-6)
  T_K: number;
}
