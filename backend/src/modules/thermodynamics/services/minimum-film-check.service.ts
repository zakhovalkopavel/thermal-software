import { Injectable } from '@nestjs/common';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import {
  CompoundLiquidBounds,
  CompoundLiquidValue,
  CompoundValueBuilder,
} from '../../../common/thermal/utils/compound-data';
import { CompoundPropertyResolver } from '../../../common/thermal/utils/compound-properties/compound-property-resolver';
import { brentq } from '../../../common/utils/root-finding';
import { MINIMUM_FILM } from '../constants/minimum-film.constants';
import { LeidenfrostLiquidProps } from '../types/leidenfrost-liquid-props.type';
import { LeidenfrostRequest } from '../types/leidenfrost-request.type';
import { LeidenfrostWallProps } from '../types/leidenfrost-wall-props.type';
import { MinimumFilmCheck } from '../types/minimum-film-check.type';
import { MinimumFilmChecks } from '../types/minimum-film-checks.type';
import { BerensonMinimumFilm } from '../utils/berenson-minimum-film';
import { GroeneveldStewart } from '../utils/groeneveld-stewart';
import { HenryMinimumFilm } from '../utils/henry-minimum-film';
import { IloejeMinimumFilm } from '../utils/iloeje-minimum-film';
import { LeidenfrostIdentity } from '../utils/leidenfrost-identity';
import { PetersonBajorek } from '../utils/peterson-bajorek';
import { CompoundFluidPropsService } from './compound-fluid-props.service';
import { LeidenfrostPropsService } from './leidenfrost-props.service';

/** Evaluates Berenson, Henry, Iloeje, Groeneveld–Stewart and Peterson–Bajorek. */
@Injectable()
export class MinimumFilmCheckService {
  constructor(
    private readonly props: LeidenfrostPropsService,
    private readonly fluidProps: CompoundFluidPropsService,
  ) {}

  evaluate(request: LeidenfrostRequest): MinimumFilmChecks {
    const liquid = this.props.liquid(request);
    const berenson = this.berenson(request, liquid);
    return {
      berenson,
      henry: this.henry(request, liquid, berenson.temperature_K),
      iloeje: this.iloeje(request, liquid, berenson.temperature_K),
      groeneveldStewart: this.groeneveld(request, liquid),
      petersonBajorek: this.peterson(request, liquid, berenson.temperature_K),
    };
  }

  private berenson(
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps | undefined,
  ): MinimumFilmCheck {
    if (!liquid?.rho_kg_m3 || !liquid.mu_Pa_s || !liquid.sigma_N_m || !liquid.h_fg_J_kg) {
      return MinimumFilmCheckService.missing();
    }
    const root = this.berensonRoot(request, liquid);
    if (root === undefined) return { warnings: [], reason: MINIMUM_FILM.noRoot };
    return { temperature_K: root, warnings: [] };
  }

  private henry(
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps | undefined,
    berenson_K: number | undefined,
  ): MinimumFilmCheck {
    if (berenson_K === undefined || !liquid?.h_fg_J_kg) return MinimumFilmCheckService.missing();
    const bulk = this.liquidAt(request, request.T_fluid_K);
    const wall = this.props.wall({ ...request, T_surface_K: berenson_K });
    if (!bulk || !wall) return MinimumFilmCheckService.missing();
    const temperature = HenryMinimumFilm.temperatureK({
      berensonTemperature_K: berenson_K,
      T_fluid_K: request.T_fluid_K,
      T_sat_K: liquid.T_sat_K,
      liquidLambda_W_mK: bulk.lambda,
      liquidRho_kg_m3: bulk.rho,
      liquidCp_J_kgK: bulk.cp,
      wallLambda_W_mK: wall.lambda_W_mK,
      wallRho_kg_m3: wall.rho_kg_m3,
      wallCp_J_kgK: wall.cp_J_kgK,
      h_fg_J_kg: liquid.h_fg_J_kg,
    });
    if (temperature === undefined) return MinimumFilmCheckService.missing();
    return { temperature_K: temperature, warnings: [] };
  }

  private iloeje(
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps | undefined,
    berenson_K: number | undefined,
  ): MinimumFilmCheck {
    if (LeidenfrostIdentity.catalogueId(request) !== MINIMUM_FILM.waterId) {
      return { warnings: [], reason: MINIMUM_FILM.waterOnly };
    }
    if (berenson_K === undefined || !liquid) return MinimumFilmCheckService.missing();
    const quality = request.quality ?? 0;
    if (quality < 0) return { warnings: [], reason: MINIMUM_FILM.negativeQuality };
    const massFlux = request.massFlux_kg_m2s ?? 0;
    const superheat = IloejeMinimumFilm.superheatK({
      berensonSuperheat_K: berenson_K - liquid.T_sat_K,
      quality,
      massFlux_kg_m2s: massFlux,
    });
    if (superheat === undefined) return MinimumFilmCheckService.missing();
    const warnings = IloejeMinimumFilm.outsidePrintedRange(massFlux)
      ? [MINIMUM_FILM.iloejeFluxRange]
      : [];
    return { temperature_K: liquid.T_sat_K + superheat, warnings };
  }

  private groeneveld(
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps | undefined,
  ): MinimumFilmCheck {
    if (LeidenfrostIdentity.catalogueId(request) !== MINIMUM_FILM.waterId) {
      return { warnings: [], reason: MINIMUM_FILM.waterOnly };
    }
    if (!liquid?.criticalPressure_Pa || !liquid.cp_J_kgK || !liquid.h_fg_J_kg) {
      return MinimumFilmCheckService.missing();
    }
    const warnings: string[] = [];
    let quality = request.quality;
    if (quality === undefined) {
      quality = GroeneveldStewart.equilibriumQuality({
        liquidCp_J_kgK: liquid.cp_J_kgK,
        h_fg_J_kg: liquid.h_fg_J_kg,
        deltaT_sub_K: liquid.T_sat_K - request.T_fluid_K,
      });
      if (quality === undefined) return MinimumFilmCheckService.missing();
      if (liquid.T_sat_K - request.T_fluid_K > 0) warnings.push(MINIMUM_FILM.groeneveldQualityMap);
    }
    const T_satAtLimit_K = CompoundLiquidBounds.forCompound(
      MINIMUM_FILM.waterId,
      MINIMUM_FILM.groeneveldPressureLimit_MPa * MINIMUM_FILM.paPerMPa,
    ).boilingPoint_K;
    const temperature = GroeneveldStewart.temperatureK({
      P_Pa: request.P_Pa,
      quality,
      T_sat_K: liquid.T_sat_K,
      T_satAtLimit_K: T_satAtLimit_K ?? 0,
      criticalPressure_Pa: liquid.criticalPressure_Pa,
    });
    if (temperature === undefined) return MinimumFilmCheckService.missing();
    return { temperature_K: temperature, warnings };
  }

  private peterson(
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps | undefined,
    berenson_K: number | undefined,
  ): MinimumFilmCheck {
    if (LeidenfrostIdentity.catalogueId(request) !== MINIMUM_FILM.waterId) {
      return { warnings: [], reason: MINIMUM_FILM.waterOnly };
    }
    if (berenson_K === undefined || !liquid?.criticalTemperature_K || !liquid.h_fg_J_kg) {
      return MinimumFilmCheckService.missing();
    }
    const bulk = this.liquidAt(request, request.T_fluid_K);
    const wall = this.props.wall({ ...request, T_surface_K: berenson_K });
    if (!bulk || !wall) return MinimumFilmCheckService.missing();
    const temperature = PetersonBajorek.temperatureK({
      berensonTemperature_K: berenson_K,
      T_sat_K: liquid.T_sat_K,
      T_fluid_K: request.T_fluid_K,
      criticalTemperature_K: liquid.criticalTemperature_K,
      liquidLambda_W_mK: bulk.lambda,
      liquidRho_kg_m3: bulk.rho,
      liquidCp_J_kgK: bulk.cp,
      wallLambda_W_mK: wall.lambda_W_mK,
      wallRho_kg_m3: wall.rho_kg_m3,
      wallCp_J_kgK: wall.cp_J_kgK,
      h_fg_J_kg: liquid.h_fg_J_kg,
      roughness_um: request.surfaceRoughness_um,
    });
    if (temperature === undefined) return MinimumFilmCheckService.missing();
    const warnings = PetersonBajorek.outsidePrintedRange(
      request.P_Pa,
      liquid.T_sat_K - request.T_fluid_K,
    ) ? [MINIMUM_FILM.petersonRange] : [];
    return { temperature_K: temperature, warnings };
  }

  private berensonRoot(
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps,
  ): number | undefined {
    const residual = (T_wall_K: number): number => {
      const superheat = this.berensonSuperheat(request, liquid, T_wall_K);
      if (superheat === undefined) return Number.NaN;
      return T_wall_K - liquid.T_sat_K - superheat;
    };
    const bracket = this.signChange(liquid.T_sat_K, residual);
    if (!bracket) return undefined;
    try {
      return brentq(residual, bracket[0], bracket[1]).root;
    } catch {
      return undefined;
    }
  }

  private berensonSuperheat(
    request: LeidenfrostRequest,
    liquid: LeidenfrostLiquidProps,
    T_wall_K: number,
  ): number | undefined {
    const vapour = this.vapour(request, 0.5 * (T_wall_K + liquid.T_sat_K));
    if (!vapour || !liquid.rho_kg_m3 || !liquid.mu_Pa_s || !liquid.sigma_N_m || !liquid.h_fg_J_kg) {
      return undefined;
    }
    return BerensonMinimumFilm.superheatK({
      rhoLiquid_kg_m3: liquid.rho_kg_m3,
      rhoVapour_kg_m3: vapour.rho,
      h_fg_J_kg: liquid.h_fg_J_kg,
      vapourLambda_W_mK: vapour.lambda,
      sigma_N_m: liquid.sigma_N_m,
      liquidMu_Pa_s: liquid.mu_Pa_s,
      g_m_s2: PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2,
    });
  }

  private signChange(
    T_sat_K: number,
    residual: (T_wall_K: number) => number,
  ): [number, number] | undefined {
    let previous_K = T_sat_K + MINIMUM_FILM.berensonWallScanStart_K;
    let previous = residual(previous_K);
    for (
      let T_wall_K = previous_K + MINIMUM_FILM.berensonWallScanStep_K;
      T_wall_K <= T_sat_K + MINIMUM_FILM.berensonWallScanStop_K;
      T_wall_K += MINIMUM_FILM.berensonWallScanStep_K
    ) {
      const current = residual(T_wall_K);
      if (Number.isFinite(previous) && Number.isFinite(current) && previous * current <= 0) {
        return [previous_K, T_wall_K];
      }
      previous_K = T_wall_K;
      previous = current;
    }
    return undefined;
  }

  private vapour(
    request: LeidenfrostRequest,
    T_K: number,
  ): { rho: number; lambda: number } | undefined {
    const compoundId = LeidenfrostIdentity.catalogueId(request);
    if (!compoundId) return undefined;
    try {
      const props = this.fluidProps.resolve(CompoundValueBuilder.fromId(compoundId), T_K, request.P_Pa);
      if (!(props.rho_kg_m3 > 0) || !(props.lambda > 0)) return undefined;
      return { rho: props.rho_kg_m3, lambda: props.lambda };
    } catch {
      return undefined;
    }
  }

  private liquidAt(
    request: LeidenfrostRequest,
    T_K: number,
  ): { rho: number; lambda: number; cp: number } | undefined {
    const compoundId = LeidenfrostIdentity.catalogueId(request);
    if (!compoundId) return undefined;
    try {
      const compound = CompoundLiquidValue.forTransport(compoundId);
      const props = this.fluidProps.resolve(compound, T_K, request.P_Pa, true);
      const resolver = new CompoundPropertyResolver(compound);
      const lambda = Number.isFinite(props.lambda) ? props.lambda : resolver.thermalConductivity(T_K);
      if (!(props.rho_kg_m3 > 0) || !(lambda > 0) || !(props.Cp_J_kgK > 0)) return undefined;
      return { rho: props.rho_kg_m3, lambda, cp: props.Cp_J_kgK };
    } catch {
      return undefined;
    }
  }

  private static missing(): MinimumFilmCheck {
    return { warnings: [], reason: MINIMUM_FILM.missingProps };
  }
}
