import { ChfInputDto } from '../../thermodynamics/dto/dimensionless/chf-input.dto';
import { DimensionlessInputDto } from '../../thermodynamics/dto/dimensionless/dimensionless-input.dto';

/** Saturation-line pool-boiling and CHF requests for one solution. */
export type SolutionPoolBoilingRequest = {
  boilingK: number;
  film: DimensionlessInputDto;
  chf: ChfInputDto;
};
