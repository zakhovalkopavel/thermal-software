/**
 * Vapor-pressure coefficient file written from Methods Table 3.1.
 * Absent until the Surya dataset build reads that table.
 */
export type AseyevVaporPressureCoefficients = {
  content: 'coefficients';
  equations: Array<{ id: string }>;
  tables?: Array<{
    groups?: Array<{ formula?: string }>;
  }>;
};
