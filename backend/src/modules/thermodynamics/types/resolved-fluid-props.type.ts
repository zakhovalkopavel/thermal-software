import {
  EquationValidity,
  MixtureValidity,
} from '../../../common/thermal/types';
import { FluidTransportScalars } from './fluid-transport-scalars.type';

/** Rich fluid transport properties with optional validity metadata. */
export type ResolvedFluidProps = FluidTransportScalars & {
  validity?: EquationValidity;
  mixtureValidity?: MixtureValidity;
};
