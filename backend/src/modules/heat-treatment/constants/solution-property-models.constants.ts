import { SOLUTION_DATA_MODEL } from './solution-data-model.constants';

/**
 * Ranked models per transport/activity property.
 * Auto-select walks this list and picks the first model that covers the solute
 * and returns an in-range value (coverage and stated fit quality).
 */
export const SOLUTION_PROPERTY_MODELS = {
  density: [
    SOLUTION_DATA_MODEL.CONDE_2014,
    SOLUTION_DATA_MODEL.LALIBERTE_2009,
    SOLUTION_DATA_MODEL.LALIBERTE_COOPER_2004,
    SOLUTION_DATA_MODEL.ASEYEV_METHODS,
  ],
  viscosity: [
    SOLUTION_DATA_MODEL.LALIBERTE_2009,
    SOLUTION_DATA_MODEL.ASEYEV_METHODS,
    SOLUTION_DATA_MODEL.CONDE_2014,
  ],
  thermalConductivity: [
    SOLUTION_DATA_MODEL.MAGOMEDOV_1998,
    SOLUTION_DATA_MODEL.MOHAMAD_2022,
    SOLUTION_DATA_MODEL.WANG_ANDERKO_2012,
    SOLUTION_DATA_MODEL.ASEYEV_METHODS,
    SOLUTION_DATA_MODEL.CONDE_2014,
  ],
  heatCapacity: [
    SOLUTION_DATA_MODEL.LALIBERTE_2009,
    SOLUTION_DATA_MODEL.ASEYEV_METHODS,
    SOLUTION_DATA_MODEL.CONDE_2014,
  ],
  surfaceTension: [
    SOLUTION_DATA_MODEL.CONDE_2014,
    SOLUTION_DATA_MODEL.LILU_2001,
    SOLUTION_DATA_MODEL.MATUBAYASI_2013,
    SOLUTION_DATA_MODEL.ASEYEV_METHODS,
  ],
  waterActivity: [
    SOLUTION_DATA_MODEL.CONDE_2014,
    SOLUTION_DATA_MODEL.ZEMAITIS_1986,
  ],
  meanIonicActivityCoefficient: [
    SOLUTION_DATA_MODEL.ZEMAITIS_1986,
  ],
} as const;
