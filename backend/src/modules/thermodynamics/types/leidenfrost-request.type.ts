import { FlowGeometry } from '../enums/flow-geometry.enum';
import { LeidenfrostContact } from '../enums/leidenfrost-contact.enum';
import { LeidenfrostLiquidKind } from '../enums/leidenfrost-liquid-kind.enum';
import { LeidenfrostModel } from '../enums/leidenfrost-model.enum';
import { LeidenfrostWallClass } from '../enums/leidenfrost-wall-class.enum';

/** Inputs for one Leidenfrost gate evaluation. */
export type LeidenfrostRequest = {
  compoundId?: string;
  fluid?: string;
  liquidKind?: LeidenfrostLiquidKind;
  contact?: LeidenfrostContact;
  coolingCurveId?: string;
  T_fluid_K: number;
  T_sat_K?: number;
  P_Pa: number;
  geometry?: FlowGeometry;
  massFlux_kg_m2s?: number;
  w_m_s?: number;
  wallClass?: LeidenfrostWallClass;
  wallCompoundId?: string;
  wallAtomicWeight?: number;
  wallLambda_W_mK?: number;
  wallRho_kg_m3?: number;
  wallCp_J_kgK?: number;
  wallCoated?: boolean;
  surfaceFactorGamma?: number;
  contactAngle_deg?: number;
  T_surface_K?: number;
  quality?: number;
  surfaceRoughness_um?: number;
  method?: LeidenfrostModel;
  wallOxidized?: boolean;
  coatingThickness_m?: number;
  coatingLambda_W_mK?: number;
  inclination_deg?: number;
};
