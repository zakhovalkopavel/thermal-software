import { LEIDENFROST } from '../constants/leidenfrost.constants';
import { MINIMUM_FILM } from '../constants/minimum-film.constants';
import { LeidenfrostContact } from '../enums/leidenfrost-contact.enum';
import { LeidenfrostWallClass } from '../enums/leidenfrost-wall-class.enum';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { LeidenfrostIdentity } from './leidenfrost-identity';

/** Printed fluid and range tests for one Leidenfrost gate row. */
export class LeidenfrostBoundary {
  static subcoolingK(request: LeidenfrostRequest, T_sat_K: number): number {
    return T_sat_K - request.T_fluid_K;
  }

  static isSaturated(request: LeidenfrostRequest, T_sat_K: number): boolean {
    return request.T_fluid_K >= T_sat_K;
  }

  static carbajoSubcoolingLimitK(request: LeidenfrostRequest): number {
    return LeidenfrostIdentity.wallClass(request) === LeidenfrostWallClass.Copper
      ? LEIDENFROST.carbajoCopperSubcoolingWarn_K
      : LEIDENFROST.carbajoStainlessSubcoolingWarn_K;
  }

  static iloejeInside(
    request: LeidenfrostRequest,
    compoundId: string | undefined,
    massFlux_kg_m2s: number,
  ): boolean {
    if (!LeidenfrostIdentity.isWater(compoundId) || !LeidenfrostIdentity.isPipe(request.geometry)) {
      return false;
    }
    const quality = request.quality ?? 0;
    if (quality < 0) return false;
    const pressureGap = Math.abs(request.P_Pa - LEIDENFROST.iloejePressure_Pa)
      / LEIDENFROST.iloejePressure_Pa;
    if (pressureGap > LEIDENFROST.iloejePressureBand) return false;
    const english = massFlux_kg_m2s * MINIMUM_FILM.lbPerHrFt2PerKgM2s;
    return english >= MINIMUM_FILM.iloejeFluxMin_lb_hr_ft2
      && english <= MINIMUM_FILM.iloejeFluxMax_lb_hr_ft2;
  }

  static petersonInside(
    request: LeidenfrostRequest,
    compoundId: string | undefined,
    T_sat_K: number,
  ): boolean {
    if (!LeidenfrostIdentity.isWater(compoundId)) return false;
    if (!LeidenfrostIdentity.isVerticalCylinder(request.geometry)) return false;
    const subcooling = LeidenfrostBoundary.subcoolingK(request, T_sat_K);
    return request.P_Pa >= MINIMUM_FILM.petersonPressureMin_Pa
      && request.P_Pa <= MINIMUM_FILM.petersonPressureMax_Pa
      && subcooling >= 0
      && subcooling <= MINIMUM_FILM.petersonSubcoolingMax_K;
  }

  static groeneveldInside(
    request: LeidenfrostRequest,
    compoundId: string | undefined,
    criticalPressure_Pa: number | undefined,
  ): boolean {
    if (!LeidenfrostIdentity.isWater(compoundId)) return false;
    if (!(request.P_Pa > LEIDENFROST.groeneveldPressureMin_Pa)) return false;
    return criticalPressure_Pa === undefined || request.P_Pa < criticalPressure_Pa;
  }

  static carbajoInside(
    request: LeidenfrostRequest,
    compoundId: string | undefined,
    T_sat_K: number,
  ): boolean {
    if (!LeidenfrostIdentity.isWater(compoundId)) return false;
    if ((request.contact ?? LeidenfrostContact.Immersion) !== LeidenfrostContact.Immersion) {
      return false;
    }
    if (request.P_Pa >= LEIDENFROST.carbajoShortcutPressure_Pa) return false;
    if (LeidenfrostIdentity.isSteel(request)) return true;
    const subcooling = LeidenfrostBoundary.subcoolingK(request, T_sat_K);
    const copper = LeidenfrostIdentity.wallClass(request) === LeidenfrostWallClass.Copper;
    return (copper || subcooling > 0)
      && subcooling <= LeidenfrostBoundary.carbajoSubcoolingLimitK(request);
  }

  /** Baumeister–Simon range for liquids other than water. An unknown critical pressure passes. */
  static belowPressureRatio(P_Pa: number, criticalPressure_Pa: number | undefined): boolean {
    return criticalPressure_Pa === undefined
      || P_Pa / criticalPressure_Pa <= LEIDENFROST.pressureRatioWarn;
  }

  static henryInside(
    request: LeidenfrostRequest,
    compoundId: string | undefined,
    wallKnown: boolean,
  ): boolean {
    if (!wallKnown || !LeidenfrostIdentity.isHenryFluid(compoundId)) return false;
    return LeidenfrostBoundary.withinBerensonPressure(compoundId, request.P_Pa);
  }

  static berensonInside(
    request: LeidenfrostRequest,
    compoundId: string | undefined,
    T_sat_K: number,
    henryWallKnown: boolean,
  ): boolean {
    if (!LeidenfrostBoundary.isSaturated(request, T_sat_K)) return false;
    if (henryWallKnown && LeidenfrostIdentity.isHenryFluid(compoundId)) return false;
    return LeidenfrostBoundary.withinBerensonPressure(compoundId, request.P_Pa);
  }

  static withinBerensonPressure(compoundId: string | undefined, P_Pa: number): boolean {
    const id = LeidenfrostIdentity.fluidKey(compoundId);
    if (id === 'water') return P_Pa <= LEIDENFROST.berensonWaterPressureMax_Pa;
    if (id === 'ethanol') return P_Pa <= LEIDENFROST.berensonEthanolPressureMax_Pa;
    return true;
  }
}
