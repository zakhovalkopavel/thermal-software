import { SolutionComponent } from './solution-component.type';

/**
 * State of an aqueous solution of two or more salts.
 */
export type SolutionMixtureQuery = {
  components: SolutionComponent[];
  temperatureK: number;
  pressurePa: number;
};
