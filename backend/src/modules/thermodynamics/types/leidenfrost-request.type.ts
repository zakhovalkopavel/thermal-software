import { FlowGeometry } from '../enums/flow-geometry.enum';
import { LeidenfrostContact } from '../enums/leidenfrost-contact.enum';
import { LeidenfrostLiquidKind } from '../enums/leidenfrost-liquid-kind.enum';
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
  wallClass?: LeidenfrostWallClass;
  wallCompoundId?: string;
  wallAtomicWeight?: number;
  wallLambda_W_mK?: number;
  wallRho_kg_m3?: number;
  wallCp_J_kgK?: number;
  wallCoated?: boolean;
  surfaceFactorGamma?: number;
  T_surface_K?: number;
};
