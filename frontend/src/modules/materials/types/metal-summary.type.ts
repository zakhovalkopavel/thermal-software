import type { TemperatureRange } from './temperature-range.type';

export type MetalSummary = {
  materialId: string;
  name: string;
  description: string;
  group?: string;
  family?: string;
  availableProperties?: string[];
  hasDonorFill?: boolean;
  /** Present only for poly grades that define ε. */
  emissivityRange_K?: TemperatureRange;
  /** Present when λ is available (poly fit window or table knot domain). */
  lambdaRange_K?: TemperatureRange;
  /** True when λ, ρ, and Cp are available so a = λ/(ρ·Cp) can be computed. */
  canComputeDiffusivity?: boolean;
  /** Melting point or solidus [K] when the source publishes it. */
  meltingPoint_K?: number;
};
