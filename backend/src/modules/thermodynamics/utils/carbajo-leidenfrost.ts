import { LEIDENFROST } from '../constants/leidenfrost.constants';

/** Carbajo 1985 minimum film-boiling superheat for immersion. */
export class CarbajoLeidenfrost {
  static isothermalWaterK(criticalTemperature_K: number, T_sat_K: number, mu_Pa_s: number): number {
    return (criticalTemperature_K - T_sat_K) / (LEIDENFROST.carbajoWaterIsoDivisor * Math.sqrt(mu_Pa_s));
  }

  static isothermalEthanolK(criticalTemperature_K: number, T_sat_K: number, mu_Pa_s: number): number {
    return (criticalTemperature_K - T_sat_K) / (LEIDENFROST.carbajoEthanolIsoDivisor * Math.sqrt(mu_Pa_s));
  }

  static isothermalGeneralK(criticalTemperature_K: number, T_sat_K: number, mu_Pa_s: number): number {
    const inner = (criticalTemperature_K - T_sat_K) / Math.sqrt(mu_Pa_s);
    return (LEIDENFROST.carbajoGeneralPrefactor / Math.pow(criticalTemperature_K, LEIDENFROST.carbajoGeneralTcExponent))
      * Math.sqrt(inner);
  }

  static stainlessShortcutK(deltaT_sub_K: number): number {
    return LEIDENFROST.carbajoStainlessSlope * deltaT_sub_K + LEIDENFROST.carbajoStainlessIntercept_K;
  }

  static zircaloyShortcutK(deltaT_sub_K: number): number {
    return LEIDENFROST.carbajoZircaloySlope * deltaT_sub_K + LEIDENFROST.carbajoZircaloyIntercept_K;
  }

  static flowFactor(massFlux_kg_m2s: number): number {
    const g = massFlux_kg_m2s <= LEIDENFROST.carbajoFlowZeroBelow
      ? 0
      : Math.min(massFlux_kg_m2s, LEIDENFROST.carbajoFlowCap);
    return 1 + LEIDENFROST.carbajoFlowCoeff * Math.pow(g, LEIDENFROST.carbajoFlowExponent);
  }

  static beta(liquid: { lambda: number; rho: number; cp: number }, wall: { lambda: number; rho: number; cp: number }): number {
    return Math.sqrt((liquid.lambda * liquid.rho * liquid.cp) / (wall.lambda * wall.rho * wall.cp));
  }

  static subcoolingFactor(input: {
    liquidCp: number;
    h_fg: number;
    h_f: number;
    beta: number;
    wallCp: number;
    deltaTiso_K: number;
  }): number {
    const inner = input.beta * input.h_fg / (input.wallCp * input.deltaTiso_K);
    return (LEIDENFROST.carbajoARefCp / input.liquidCp) * (input.h_fg / input.h_f) * Math.pow(inner, 0.1);
  }

  static generalSuperheatK(input: {
    deltaTiso_K: number;
    beta: number;
    gamma: number;
    massFlux_kg_m2s: number;
    a: number;
    deltaT_sub_K: number;
  }): number {
    return input.deltaTiso_K * (1 + input.beta * input.gamma) * CarbajoLeidenfrost.flowFactor(input.massFlux_kg_m2s)
      + input.a * input.deltaT_sub_K;
  }
}
