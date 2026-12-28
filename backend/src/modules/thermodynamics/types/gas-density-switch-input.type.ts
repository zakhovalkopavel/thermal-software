import { DensityModel } from '../enums/density-model.enum';

/** Reduced state and capability flags used by the gas-density switch. */
export type GasDensitySwitchInput = {
  Tr: number;
  Pr: number;
  hasCriticals: boolean;
  pureWater: boolean;
  allPengRobinson: boolean;
  allCoolprop: boolean;
  requested: DensityModel;
  T_K: number;
  P_Pa: number;
};
