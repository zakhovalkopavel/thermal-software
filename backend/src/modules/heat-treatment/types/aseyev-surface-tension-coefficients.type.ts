/**
 * Stored surface-tension constants for Aseyev equations (5.4) and (5.5).
 * `B` is N/m. The file is absent until the Surya dataset build writes it.
 */
export type AseyevSurfaceTensionCoefficients = {
  content: 'coefficients';
  basis: { ref: string };
  equations: Array<{ id: string; expression: string }>;
  constants: {
    factor: number;
    B: number;
    b: number;
    mu: number;
    Tc: number;
  };
};
