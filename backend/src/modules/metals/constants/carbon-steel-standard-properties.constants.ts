/**
 * Shared ρ (and room-T Cp for poly grades) for carbon / low-alloy steel families.
 * ASM tables often omit density for these grades; values are nearly constant in practice
 * (~7850 kg/m³; Cp ≈ 480 J/(kg·K) near 20 °C). Not applied to stainless / tool steels.
 */
export const CARBON_STEEL_STANDARD_PROPERTIES = {
  DENSITY_KGM3: 7850,
  /** Used only when no specificHeat series exists (e.g. poly mild_steel). */
  SPECIFIC_HEAT_JKGK: 480,
  DENSITY_FALLBACK_FAMILIES: [
    'carbon',
    'low-alloy',
    'free-cutting',
    'hsla',
    'merchant',
  ] as const,
} as const;
