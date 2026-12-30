import { CARBAJO_SURFACE_GAMMA } from '../constants/carbajo-surface-gamma.constants';
import { LEIDENFROST } from '../constants/leidenfrost.constants';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { LeidenfrostIdentity } from './leidenfrost-identity';

/** Chooses the Carbajo surface factor: caller value, then Table 6, then a smooth wall. */
export class CarbajoSurfaceGamma {
  static of(request: LeidenfrostRequest): number {
    if (request.surfaceFactorGamma !== undefined) return request.surfaceFactorGamma;
    const printed = CARBAJO_SURFACE_GAMMA[LeidenfrostIdentity.wallClass(request)];
    if (!printed) return LEIDENFROST.carbajoSmoothGamma;
    return request.wallOxidized ? printed.oxidized : printed.clean;
  }

  static isAssumed(request: LeidenfrostRequest): boolean {
    return request.surfaceFactorGamma === undefined
      && CARBAJO_SURFACE_GAMMA[LeidenfrostIdentity.wallClass(request)] === undefined;
  }
}
