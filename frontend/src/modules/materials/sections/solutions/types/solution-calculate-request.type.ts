export type SolutionCalculateRequest =
  | {
      kind: 'single';
      solute: string;
      massFraction: number;
      temperatureK: number;
      pressurePa: number;
    }
  | {
      kind: 'mixture';
      components: Array<{ solute: string; massFraction: number }>;
      temperatureK: number;
      pressurePa: number;
    };
