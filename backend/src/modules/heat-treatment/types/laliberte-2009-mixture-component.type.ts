import { SolutionDataSoluteBlock } from './solution-data-solute-block.type';

/**
 * One salt in a Laliberté 2009 mixture: its mass fraction and coefficient block.
 */
export type Laliberte2009MixtureComponent = {
  massFraction: number;
  block: SolutionDataSoluteBlock;
};
