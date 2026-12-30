export type BoilingCurveRequest = {
  compoundId: string;
  P_Pa: number;
  T_fluid_K?: number;
  /** Bath temperature below saturation; replaces T_fluid_K. */
  bathSubcooling_K?: number;
  wallCompoundId?: string;
  wallOxidized?: boolean;
  surfaceFactorGamma?: number;
  diameter_m?: number;
};
