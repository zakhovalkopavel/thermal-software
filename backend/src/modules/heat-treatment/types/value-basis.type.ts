import { ExtractorRunBasis } from './extractor-run-basis.type';
import { LiteratureBasis } from './literature-basis.type';

/**
 * Every stored heat-treatment value must carry one of these bases.
 */
export type ValueBasis = LiteratureBasis | ExtractorRunBasis;
