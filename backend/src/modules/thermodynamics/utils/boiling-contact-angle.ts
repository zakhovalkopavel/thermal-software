import { BOILING_CURVE } from '../constants/boiling-curve.constants';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { LeidenfrostIdentity } from './leidenfrost-identity';

/** Contact angle for Kalinin (62). Water keeps the default of the Leidenfrost gate. */
export class BoilingContactAngle {
  static of(request: LeidenfrostRequest): { angle_deg?: number; assumed: boolean } {
    if (request.contactAngle_deg !== undefined) {
      return { angle_deg: request.contactAngle_deg, assumed: false };
    }
    const id = LeidenfrostIdentity.catalogueId(request);
    if (LeidenfrostIdentity.isWater(id)) return { assumed: false };
    if (LeidenfrostIdentity.isCryogen(LeidenfrostIdentity.fluidKey(id))) {
      return { angle_deg: BOILING_CURVE.cryogenContactAngle_deg, assumed: false };
    }
    const measured = id ? BOILING_CURVE.contactAngle_deg[id] : undefined;
    return measured !== undefined
      ? { angle_deg: measured, assumed: false }
      : { angle_deg: BOILING_CURVE.otherContactAngle_deg, assumed: true };
  }
}
