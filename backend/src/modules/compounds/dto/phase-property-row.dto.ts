import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Properties of one state at one T; a field is absent when it is not published or not valid at T. */
export class PhasePropertyRowDto {
  @ApiProperty({ description: 'Temperature [K]' })
  T_K: number;

  @ApiPropertyOptional({ description: 'Isobaric heat capacity [J/(kg·K)]' })
  Cp_J_kgK?: number;

  @ApiPropertyOptional({ description: 'Isochoric heat capacity [J/(kg·K)]; gas' })
  Cv_J_kgK?: number;

  @ApiPropertyOptional({ description: 'Cp/Cv [-]; gas' })
  gamma?: number;

  @ApiPropertyOptional({ description: 'Density [kg/m³]; gas and liquid' })
  rho_kg_m3?: number;

  @ApiPropertyOptional({ description: 'Dynamic viscosity [Pa·s]; gas and liquid' })
  mu_Pa_s?: number;

  @ApiPropertyOptional({ description: 'Kinematic viscosity [m²/s]; gas and liquid' })
  nu_m2s?: number;

  @ApiPropertyOptional({ description: 'Thermal conductivity [W/(m·K)]' })
  lambda_WmK?: number;

  @ApiPropertyOptional({ description: 'Thermal diffusivity λ/(ρ·Cp) [m²/s]; for a solid ρ is the room-temperature value' })
  a_m2s?: number;

  @ApiPropertyOptional({ description: 'Prandtl number [-]; gas and liquid' })
  Pr?: number;

  @ApiPropertyOptional({ description: 'Surface tension [N/m]; liquid' })
  sigma_N_m?: number;

  @ApiPropertyOptional({ description: 'Enthalpy of vaporization [J/mol]; liquid' })
  enthalpyVaporization_J_mol?: number;

  @ApiPropertyOptional({ description: 'Saturation pressure [Pa]; liquid' })
  vaporPressure_Pa?: number;

  @ApiPropertyOptional({ description: 'Solubility in water, mass fraction [-]; liquid' })
  waterSolubility?: number;

  @ApiPropertyOptional({ description: 'Formation-referenced molar enthalpy [J/mol]' })
  H_J_mol?: number;

  @ApiPropertyOptional({ description: 'Molar entropy [J/(mol·K)]' })
  S_J_molK?: number;

  @ApiPropertyOptional({ description: 'Molar Gibbs energy H − T·S [J/mol]' })
  G_J_mol?: number;
}
