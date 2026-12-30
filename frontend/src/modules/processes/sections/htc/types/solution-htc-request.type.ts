export type SolutionHtcRequest = {
  solute: string;
  massFraction: number;
  temperatureK: number;
  pressurePa: number;
  T_surface_K: number;
  geometry: string;
  dimensions: Record<string, number>;
  surface?: { surfaceMaterial?: string; surfaceMaterialKind?: string };
  T_initial_K?: number;
  partRadius_m?: number;
  g_m_s2?: number;
  regime?: 'convection' | 'nucleate';
  preferredCorrelation?: string;
  compareAll?: boolean;
  compareKeys?: string[];
  comparison?: {
    solute?: string;
    massFraction?: number;
    temperatureK?: number;
  };
};
