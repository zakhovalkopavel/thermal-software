import { STANDARD_CONDITIONS } from '../../../common/thermal/constants/standard-conditions.constants';
import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { LEIDENFROST } from '../constants/leidenfrost.constants';
import { LeidenfrostContact } from '../enums/leidenfrost-contact.enum';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { HtcBoilingTemperature } from './htc-boiling-temperature';
import { LeidenfrostIdentity } from './leidenfrost-identity';

/** Builds a Leidenfrost request from an HTC calculator input. */
export class LeidenfrostRequestFromDto {
  static of(dto: DimensionlessInputDto): LeidenfrostRequest {
    const surface = dto.surface;
    const wallCompoundId = surface?.wallCompoundId ?? surface?.surfaceMaterial;
    const request: LeidenfrostRequest = {
      compoundId: dto.compoundId,
      fluid: dto.fluid,
      liquidKind: surface?.liquidKind,
      contact: surface?.leidenfrostContact ?? LeidenfrostContact.Immersion,
      coolingCurveId: surface?.coolingCurveId,
      T_fluid_K: dto.T_fluid_K ?? STANDARD_CONDITIONS.TEMPERATURE_K,
      T_sat_K: dto.poolBoiling?.T_sat_K ?? HtcBoilingTemperature.of(dto),
      P_Pa: dto.P_Pa ?? STANDARD_CONDITIONS.PRESSURE_PA,
      geometry: dto.geometry,
      massFlux_kg_m2s: surface?.massFlux_kg_m2s ?? dto.flowBoiling?.G_kg_m2s,
      w_m_s: dto.w_m_s,
      wallClass: surface?.wallClass,
      wallCompoundId,
      wallAtomicWeight: surface?.wallAtomicWeight,
      wallLambda_W_mK: dto.poolBoiling?.wallLambda_W_mK,
      wallRho_kg_m3: dto.poolBoiling?.wallRho_kg_m3,
      wallCp_J_kgK: dto.poolBoiling?.wallCp_J_kgK,
      wallCoated: surface?.wallCoated,
      surfaceFactorGamma: surface?.surfaceFactorGamma ?? LEIDENFROST.carbajoSmoothGamma,
      T_surface_K: dto.T_surface_K,
      quality: surface?.quality,
      surfaceRoughness_um: surface?.surfaceRoughness_um,
      method: surface?.leidenfrostMethod,
      wallOxidized: surface?.wallOxidized,
      coatingThickness_m: surface?.coatingThickness_m,
      coatingLambda_W_mK: surface?.coatingLambda_W_mK,
      inclination_deg: surface?.inclination_deg,
    };
    if (!request.wallClass) request.wallClass = LeidenfrostIdentity.wallClass(request);
    return request;
  }
}
