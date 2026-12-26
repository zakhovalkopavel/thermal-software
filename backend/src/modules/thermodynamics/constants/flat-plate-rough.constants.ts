/** No rough-plate correlation is implemented; the smooth-plate result is flagged. */
export const FLAT_PLATE_ROUGH = {
  SMOOTH_PLATE_WARNING:
    'Surface roughness is not modelled: this is a smooth-plate correlation.',
} as const;
