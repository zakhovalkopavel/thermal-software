import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { LeidenfrostInputDto } from '../dto/dimensionless/leidenfrost-input.dto';
import { LeidenfrostContact } from '../enums/leidenfrost-contact.enum';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { LeidenfrostIdentity } from './leidenfrost-identity';

/** Builds a Leidenfrost request from the Leidenfrost endpoint input. */
export class LeidenfrostRequestFromInput {
  static of(dto: LeidenfrostInputDto): LeidenfrostRequest {
    const request: LeidenfrostRequest = {
      compoundId: dto.compoundId,
      fluid: dto.fluid,
      liquidKind: dto.liquidKind,
      contact: dto.contact ?? LeidenfrostContact.Immersion,
      coolingCurveId: dto.coolingCurveId,
      T_fluid_K: dto.T_fluid_K ?? STANDARD_CONDITIONS.TEMPERATURE_K,
      T_sat_K: dto.T_sat_K,
      P_Pa: dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA,
      geometry: dto.geometry,
      massFlux_kg_m2s: dto.massFlux_kg_m2s,
      w_m_s: dto.w_m_s,
      wallClass: dto.wallClass,
      wallCompoundId: dto.wallCompoundId,
      wallAtomicWeight: dto.wallAtomicWeight,
      wallLambda_W_mK: dto.wallLambda_W_mK,
      wallRho_kg_m3: dto.wallRho_kg_m3,
      wallCp_J_kgK: dto.wallCp_J_kgK,
      wallCoated: dto.wallCoated,
      wallOxidized: dto.wallOxidized,
      surfaceFactorGamma: dto.surfaceFactorGamma,
      contactAngle_deg: dto.contactAngle_deg,
      T_surface_K: dto.T_surface_K,
      quality: dto.quality,
      surfaceRoughness_um: dto.surfaceRoughness_um,
      method: dto.method,
      coatingThickness_m: dto.coatingThickness_m,
      coatingLambda_W_mK: dto.coatingLambda_W_mK,
      inclination_deg: dto.inclination_deg,
    };
    if (!request.wallClass) request.wallClass = LeidenfrostIdentity.wallClass(request);
    return request;
  }
}
