import { Injectable } from '@nestjs/common';
import { LEIDENFROST } from '../constants/leidenfrost.constants';
import { LeidenfrostContact } from '../enums/leidenfrost-contact.enum';
import { LeidenfrostLiquidKind } from '../enums/leidenfrost-liquid-kind.enum';
import { LeidenfrostModel } from '../enums/leidenfrost-model.enum';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { LeidenfrostResult } from '../types/leidenfrost-result.type';
import { LeidenfrostBoundary } from '../utils/leidenfrost-boundary';
import { LeidenfrostIdentity } from '../utils/leidenfrost-identity';
import { LeidenfrostClassicalService } from './leidenfrost-classical.service';
import { LeidenfrostMethodService } from './leidenfrost-method.service';
import { LeidenfrostPropsService } from './leidenfrost-props.service';

/** First matching Leidenfrost gate row. A forced method skips the row order. */
@Injectable()
export class LeidenfrostGateService {
  constructor(
    private readonly props: LeidenfrostPropsService,
    private readonly methods: LeidenfrostMethodService,
    private readonly classical: LeidenfrostClassicalService,
  ) {}

  evaluate(request: LeidenfrostRequest): LeidenfrostResult {
    if (request.method) return this.methods.evaluate(request, request.method, true);
    if (request.coolingCurveId) return this.methods.evaluate(request, LeidenfrostModel.MeasuredCurve);
    const kind = LeidenfrostIdentity.liquidKind(request);
    if (
      kind === LeidenfrostLiquidKind.Oil
      || kind === LeidenfrostLiquidKind.Polymer
      || kind === LeidenfrostLiquidKind.Mixture
    ) {
      return { warnings: [], reason: LEIDENFROST.measuredCurveRequired };
    }
    if (kind === LeidenfrostLiquidKind.Salt) {
      return { warnings: [], reason: LEIDENFROST.saltNoModel };
    }
    const compoundId = LeidenfrostIdentity.catalogueId(request);
    const contact = request.contact ?? LeidenfrostContact.Immersion;
    if (LeidenfrostIdentity.isWater(compoundId) && contact === LeidenfrostContact.Droplet) {
      return this.methods.evaluate(request, LeidenfrostModel.WaterDroplet);
    }
    const liquid = this.props.liquid(request);
    const massFlux = this.classical.massFlux(request, liquid);
    if (
      LeidenfrostIdentity.isCryogen(LeidenfrostIdentity.fluidKey(compoundId))
      && LeidenfrostIdentity.isPipe(request.geometry)
      && massFlux > 0
    ) {
      return {
        warnings: this.pressureOnly(liquid?.criticalPressure_Pa, request.P_Pa, LEIDENFROST.pipeFlowHeld),
        reason: LEIDENFROST.pipeFlowHeld,
      };
    }
    if (LeidenfrostIdentity.isCryogen(LeidenfrostIdentity.fluidKey(compoundId))) {
      return this.methods.evaluate(request, LeidenfrostModel.Kalinin);
    }
    const T_sat_K = request.T_sat_K ?? liquid?.T_sat_K;
    if (T_sat_K === undefined) {
      return this.methods.evaluate(request, LeidenfrostModel.BaumeisterSimon);
    }
    if (LeidenfrostBoundary.iloejeInside(request, compoundId, massFlux)) {
      return this.methods.evaluate(request, LeidenfrostModel.Iloeje);
    }
    if (LeidenfrostBoundary.petersonInside(request, compoundId, T_sat_K)) {
      return this.methods.evaluate(request, LeidenfrostModel.PetersonBajorek);
    }
    if (LeidenfrostBoundary.groeneveldInside(request, compoundId, liquid?.criticalPressure_Pa)) {
      return this.methods.evaluate(request, LeidenfrostModel.GroeneveldStewart);
    }
    if (LeidenfrostBoundary.carbajoInside(request, compoundId, T_sat_K)) {
      return this.methods.evaluate(request, LeidenfrostModel.Carbajo);
    }
    const wall = this.props.wall(request);
    const wallKnown = wall !== undefined;
    if (wall && !LeidenfrostIdentity.isWater(compoundId)) {
      return this.methods.evaluate(
        request,
        wall.atomicWeight !== undefined
          && LeidenfrostBoundary.belowPressureRatio(request.P_Pa, liquid?.criticalPressure_Pa)
          ? LeidenfrostModel.BaumeisterSimon
          : LeidenfrostModel.CarbajoGeneral,
      );
    }
    if (LeidenfrostBoundary.henryInside(request, compoundId, wallKnown)) {
      return this.methods.evaluate(request, LeidenfrostModel.Henry);
    }
    if (LeidenfrostBoundary.berensonInside(request, compoundId, T_sat_K, wallKnown)) {
      return this.methods.evaluate(request, LeidenfrostModel.Berenson);
    }
    return this.methods.evaluate(request, LeidenfrostModel.BaumeisterSimon);
  }

  private pressureOnly(
    criticalPressure_Pa: number | undefined,
    P_Pa: number,
    held: string,
  ): string[] {
    if (!criticalPressure_Pa) return [held];
    if (P_Pa / criticalPressure_Pa > LEIDENFROST.pressureRatioWarn) {
      return [LEIDENFROST.pressureRatio, held];
    }
    return [held];
  }
}
