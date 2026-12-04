import { CARBON_STEEL_STANDARD_PROPERTIES } from '../constants/carbon-steel-standard-properties.constants';

type DensityFallbackFamily =
  (typeof CARBON_STEEL_STANDARD_PROPERTIES.DENSITY_FALLBACK_FAMILIES)[number];

/**
 * Whether a steel catalogue row can supply a = λ/(ρ·Cp), allowing shared ρ
 * (and room-T Cp) for carbon / low-alloy families when ASM omits them.
 */
export class SteelDiffusivityEligibility {
  static canCompute(availableProperties: string[], family?: string | null): boolean {
    if (!availableProperties.includes('thermalConductivity')) return false;
    const hasCp =
      availableProperties.includes('specificHeat')
      || SteelDiffusivityEligibility.allowsStandardProperties(family);
    const hasRho =
      availableProperties.includes('density')
      || SteelDiffusivityEligibility.allowsStandardProperties(family);
    return hasCp && hasRho;
  }

  static allowsStandardProperties(family?: string | null): boolean {
    if (!family) return false;
    return (CARBON_STEEL_STANDARD_PROPERTIES.DENSITY_FALLBACK_FAMILIES as readonly string[])
      .includes(family);
  }

  static standardDensity_kgm3(family?: string | null): number | undefined {
    return SteelDiffusivityEligibility.allowsStandardProperties(family)
      ? CARBON_STEEL_STANDARD_PROPERTIES.DENSITY_KGM3
      : undefined;
  }

  static standardSpecificHeat_JkgK(family?: string | null): number | undefined {
    return SteelDiffusivityEligibility.allowsStandardProperties(family)
      ? CARBON_STEEL_STANDARD_PROPERTIES.SPECIFIC_HEAT_JKGK
      : undefined;
  }

  static isDensityFallbackFamily(family: string): family is DensityFallbackFamily {
    return SteelDiffusivityEligibility.allowsStandardProperties(family);
  }
}
