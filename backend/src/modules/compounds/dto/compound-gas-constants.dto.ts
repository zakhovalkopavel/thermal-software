import { ApiProperty } from '@nestjs/swagger';

export class CompoundGasConstantsDto {
  @ApiProperty({ example: 'nitrogen' })
  id: string;

  @ApiProperty({ example: 'nitrogen' })
  name: string;

  @ApiProperty({ example: 'N2' })
  formula: string;

  @ApiProperty({ nullable: true, example: 0.028014 })
  molecularWeight_kg_mol: number | null;

  @ApiProperty({ nullable: true, example: 63.15 })
  meltingPoint_K: number | null;

  @ApiProperty({
    description: 'Normal boiling point ≈1 atm [K] (not pressure-dependent Tb)',
    nullable: true,
    example: 77.35,
  })
  normalBoilingPoint_K: number | null;

  @ApiProperty({
    description: 'Experimental thermal decomposition temperature [K] when published',
    nullable: true,
    example: 1200,
  })
  decompositionTemperature_K: number | null;

  @ApiProperty({
    description: 'Estimated thermal decomposition temperature [K] when published (sourced offline)',
    nullable: true,
    example: 900,
  })
  estimatedDecompositionTemperature_K: number | null;

  @ApiProperty({
    description: 'Lennard-Jones collision diameter σ [Å]',
    nullable: true,
    example: 3.667,
  })
  collisionDiameter_A: number | null;

  @ApiProperty({
    description: 'Lennard-Jones ε/kB [K]',
    nullable: true,
    example: 99.8,
  })
  epsilonToKb_K: number | null;

  @ApiProperty({ nullable: true, example: null })
  stockmayerDelta: number | null;

  @ApiProperty({ nullable: true, example: 126.2 })
  criticalTemperature_K: number | null;

  @ApiProperty({ nullable: true, example: 3.39e6 })
  criticalPressure_Pa: number | null;

  @ApiProperty({ nullable: true, example: 8.95e-5 })
  criticalVolume_m3_mol: number | null;

  @ApiProperty({ nullable: true, example: 0.037 })
  acentricFactor: number | null;

  @ApiProperty({ nullable: true, example: null })
  dipoleMoment_C_m: number | null;

  @ApiProperty({ nullable: true, example: 0 })
  enthalpyFormation298_J_mol: number | null;

  @ApiProperty({ nullable: true, example: 0 })
  gibbsEnergy298_J_mol: number | null;
}
