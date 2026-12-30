import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SolutionHtcNucleateDto } from './solution-htc-nucleate.dto';

export class SolutionHtcPointDto {
  @ApiProperty()
  solute!: string;

  @ApiProperty()
  massFraction!: number;

  @ApiProperty()
  temperatureK!: number;

  @ApiProperty()
  T_surface_K!: number;

  @ApiProperty()
  flag!: string;

  @ApiPropertyOptional()
  message?: string;

  @ApiProperty({ nullable: true, type: Number })
  h_W_m2K!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  Nu!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  Pr!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  Gr!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  Ra!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  beta_1_K!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  density_kg_m3!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  viscosity_Pa_s!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  thermalConductivity_W_mK!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  heatCapacity_J_kgK!: number | null;

  @ApiProperty({ nullable: true, type: String })
  correlation!: string | null;

  @ApiProperty({ type: SolutionHtcNucleateDto, nullable: true })
  nucleate!: SolutionHtcNucleateDto | null;
}
