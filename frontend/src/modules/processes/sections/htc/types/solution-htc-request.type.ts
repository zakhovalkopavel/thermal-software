export type SolutionHtcRequest = {
  solute: string;
  massFraction: number;
  temperatureK: number;
  pressurePa: number;
  T_surface_K: number;
  geometry: string;
  dimensions: Record<string, number>;
  g_m_s2?: number;
  regime?: 'convection' | 'nucleate';
  comparison?: {
    solute?: string;
    massFraction?: number;
    temperatureK?: number;
  };
  part?: {
    shape: string;
    thicknessM: number;
    diffusivityM2s: number;
    conductivityWmK?: number;
  };
};
