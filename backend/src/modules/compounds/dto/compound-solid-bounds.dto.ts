import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CompoundSolidBoundsDto {
  @ApiProperty({ example: 'potassium_chloride' })
  id: string;

  @ApiProperty({ nullable: true, example: '7447-40-7' })
  cas: string | null;

  @ApiProperty({ example: 'potassium chloride' })
  name: string;

  @ApiProperty({ example: 'ClK' })
  formula: string;

  @ApiProperty({ example: 'KCl' })
  displayFormula: string;

  @ApiProperty({
    description: 'True when solid Cp (equation or condensed NASA keys) is available',
    example: true,
  })
  capable: boolean;

  @ApiProperty({
    description: 'Minimum solid-phase temperature [K] (solid Cp equation floor)',
    nullable: true,
    example: 298.15,
  })
  Tmin_K: number | null;

  @ApiProperty({
    description: 'Maximum solid-phase temperature [K] (Tm, capped by decomposition temperature when published)',
    nullable: true,
    example: 1044,
  })
  Tmax_K: number | null;

  @ApiProperty({ nullable: true, example: 1044 })
  meltingPoint_K: number | null;

  @ApiProperty({
    description: 'Experimental thermal decomposition temperature [K] when published (hard-caps Tmax)',
    nullable: true,
    example: 900,
  })
  decompositionTemperature_K: number | null;

  @ApiProperty({
    description:
      'Estimated thermal decomposition temperature [K] from a sourced offline method (soft advisory; never caps Tmax)',
    nullable: true,
    example: 850,
  })
  estimatedDecompositionTemperature_K: number | null;

  @ApiPropertyOptional()
  message?: string;
}
