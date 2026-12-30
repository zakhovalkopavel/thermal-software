import type { SolutionCalculateRequest } from './solution-calculate-request.type';
import type { SolutionPropertyResult } from './solution-property-result.type';
import type { SolutionSaltSummary } from './solution-salt-summary.type';
import type { SolutionTemperatureUnit } from './solution-temperature-unit.type';

export type SolutionResultsProps = {
  request: SolutionCalculateRequest;
  result: SolutionPropertyResult;
  salts: SolutionSaltSummary[];
  temperatureUnit: SolutionTemperatureUnit;
};
