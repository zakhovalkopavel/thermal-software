import { FluidizedBedProps } from './fluidized-bed-props.type';

/** Fluidized-bed props that do not depend on the superficial velocity. */
export type FluidizedBedBase = Omit<FluidizedBedProps, 'U_m_s' | 'voidage'>;
