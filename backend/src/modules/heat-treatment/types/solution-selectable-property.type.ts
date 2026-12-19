import { SOLUTION_PROPERTY_MODELS } from '../constants/solution-property-models.constants';

/** Property keys that have a ranked model list. */
export type SolutionSelectableProperty = keyof typeof SOLUTION_PROPERTY_MODELS;
