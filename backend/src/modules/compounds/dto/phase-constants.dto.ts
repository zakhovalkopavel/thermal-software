import { ApiPropertyOptional } from '@nestjs/swagger';

/** Published T-independent scalars; a field is absent when nothing is published. */
export class PhaseConstantsDto {
  @ApiPropertyOptional({ description: 'Molar mass [kg/mol]' })
  molecularWeight_kg_mol?: number;

  @ApiPropertyOptional({ description: 'Melting point [K]' })
  meltingPoint_K?: number;

  @ApiPropertyOptional({ description: 'Normal boiling point [K]' })
  normalBoilingPoint_K?: number;

  @ApiPropertyOptional({ description: 'Decomposition temperature [K]' })
  decompositionTemperature_K?: number;

  @ApiPropertyOptional({ description: 'Estimated decomposition temperature [K]' })
  estimatedDecompositionTemperature_K?: number;

  @ApiPropertyOptional({ description: 'Critical temperature [K]' })
  criticalTemperature_K?: number;

  @ApiPropertyOptional({ description: 'Critical pressure [Pa]' })
  criticalPressure_Pa?: number;

  @ApiPropertyOptional({ description: 'Critical molar volume [m³/mol]' })
  criticalVolume_m3_mol?: number;

  @ApiPropertyOptional({ description: 'Acentric factor [-]' })
  acentricFactor?: number;

  @ApiPropertyOptional({ description: 'Dipole moment [C·m]' })
  dipoleMoment_C_m?: number;

  @ApiPropertyOptional({ description: 'Enthalpy of fusion [J/mol]' })
  enthalpyFusion_J_mol?: number;

  @ApiPropertyOptional({ description: 'Flash point [K]' })
  flashPoint_K?: number;

  @ApiPropertyOptional({ description: 'Autoignition temperature [K]' })
  autoignitionTemperature_K?: number;

  @ApiPropertyOptional({ description: 'Octanol–water partition log10 Kow [-]' })
  logKow?: number;

  @ApiPropertyOptional({ description: 'van der Waals area [m²/mol]' })
  vdwArea_m2_mol?: number;

  @ApiPropertyOptional({ description: 'van der Waals volume [m³/mol]' })
  vdwVolume_m3_mol?: number;

  @ApiPropertyOptional({ description: 'Collision diameter σ [Å]' })
  collisionDiameter_A?: number;

  @ApiPropertyOptional({ description: 'Well depth ε/kB [K]' })
  epsilonToKb_K?: number;

  @ApiPropertyOptional({ description: 'Stockmayer polar parameter δ [-]' })
  stockmayerDelta?: number;

  @ApiPropertyOptional({ description: 'Lower explosion limit, volume fraction [-]' })
  lowerExplosionLimit?: number;

  @ApiPropertyOptional({ description: 'Upper explosion limit, volume fraction [-]' })
  upperExplosionLimit?: number;

  @ApiPropertyOptional({ description: 'Density at about 298 K [kg/m³]' })
  density298_kg_m3?: number;

  @ApiPropertyOptional({ description: 'Molar volume [m³/mol]' })
  molarVolume_m3_mol?: number;

  @ApiPropertyOptional({ description: 'Dynamic viscosity at 298 K [Pa·s]' })
  viscosity298_Pa_s?: number;

  @ApiPropertyOptional({ description: 'Thermal conductivity at 298 K [W/(m·K)]' })
  thermalConductivity298_WmK?: number;

  @ApiPropertyOptional({ description: 'Hildebrand solubility parameter [Pa^0.5]' })
  solubilityParameter_Pa05?: number;

  @ApiPropertyOptional({ description: 'Solubility in water, mass fraction [-]' })
  waterSolubility?: number;

  @ApiPropertyOptional({ description: 'Cp at 298.15 K [J/(mol·K)]' })
  heatCapacity298_J_molK?: number;

  @ApiPropertyOptional({ description: 'ΔHf° at 298.15 K [J/mol]' })
  enthalpyFormation298_J_mol?: number;

  @ApiPropertyOptional({ description: 'S° at 298.15 K [J/(mol·K)]' })
  entropy298_J_molK?: number;

  @ApiPropertyOptional({ description: 'ΔGf° at 298.15 K [J/mol]' })
  gibbsEnergy298_J_mol?: number;

  @ApiPropertyOptional({ description: 'Enthalpy of combustion [J/mol]' })
  enthalpyCombustion_J_mol?: number;
}
