import type { NumberFieldSpec } from '../../../types/number-field-spec.type';

/** Fluidized-bed particle diameter on the form. Stored SI remains metres. */
export const HTC_PARTICLE_DIAMETER = {
  key: 'a',
  label: 'a  Particle diameter',
  unit: 'µm',
  min: 0,
  required: true,
  helperText: 'd_p of the bed particles',
} as const satisfies NumberFieldSpec<string>;
