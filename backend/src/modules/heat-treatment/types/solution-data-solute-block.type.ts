import { SolutionPropertyCorrelation } from './solution-property-correlation.type';

/**
 * One solute block inside a solution-data model file.
 * Conde/Zemaitis use `correlations`; Laliberté density uses coefficient fields.
 */
export type SolutionDataSoluteBlock = {
  correlations?: SolutionPropertyCorrelation[];
  coefficients?: Record<string, number | number[]>;
  equation?: string;
  validRange?: Record<string, number>;
  statistics?: Record<string, number>;
  units?: Record<string, string>;
  basis?: { ref?: string; page?: number; pages?: number[] };
  pages?: number[];
  references?: Array<{ number: string; text: string }>;
  title?: string;
  notes?: string[];
};
