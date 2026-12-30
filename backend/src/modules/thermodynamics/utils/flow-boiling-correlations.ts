import { FLOW_BOILING } from '../constants/flow-boiling.constants';
import { CorrelationName } from '../enums/correlation-name.enum';
import { FlowBoilingProps } from '../types/flow-boiling-props.type';

/** In-tube saturated flow-boiling h and Nu. Stateless. */
export class FlowBoilingCorrelations {
  static alpha(corr: CorrelationName, props: FlowBoilingProps): number | undefined {
    if (corr === CorrelationName.GungorWinterton) return FlowBoilingCorrelations.gungorWinterton(props);
    if (corr === CorrelationName.KandlikarFlowBoiling) return FlowBoilingCorrelations.kandlikar(props);
    return undefined;
  }

  static nusselt(alpha: number, props: FlowBoilingProps): number | undefined {
    if (!(alpha > 0) || !(props.lambda_l > 0) || !(props.D_m > 0)) return undefined;
    return (alpha * props.D_m) / props.lambda_l;
  }

  static gungorWinterton(props: FlowBoilingProps): number | undefined {
    const hl = FlowBoilingCorrelations.liquidAlpha(props);
    if (hl === undefined) return undefined;
    const x = FlowBoilingCorrelations.quality(props.x);
    const Bo = props.q_W_m2 / (props.G_kg_m2s * props.h_fg);
    const ratio = 1
      + FLOW_BOILING.gungorBoCoeff * (Bo ** FLOW_BOILING.gungorBoExponent)
      + FLOW_BOILING.gungorQualityCoeff
        * ((x / (1 - x)) ** FLOW_BOILING.gungorQualityExponent)
        * ((props.rho_l / props.rho_v) ** FLOW_BOILING.gungorDensityExponent);
    let h = hl * ratio;
    if (props.horizontal) {
      const Fr = FlowBoilingCorrelations.froude(props);
      h *= Fr ** (FLOW_BOILING.gungorFrLead - FLOW_BOILING.gungorFrSlope * Fr);
    }
    return h;
  }

  static kandlikar(props: FlowBoilingProps): number | undefined {
    const hl = FlowBoilingCorrelations.liquidAlpha(props);
    if (hl === undefined) return undefined;
    const x = FlowBoilingCorrelations.quality(props.x);
    const Co = ((1 - x) / x) ** FLOW_BOILING.coQualityExponent
      * (props.rho_v / props.rho_l) ** FLOW_BOILING.coDensityExponent;
    const Bo = props.q_W_m2 / (props.G_kg_m2s * props.h_fg);
    const Fr = FlowBoilingCorrelations.froude(props);
    const c5 = props.horizontal && Fr <= FLOW_BOILING.kandlikarFrCutoff
      ? FLOW_BOILING.kandlikarC5Horizontal
      : 0;
    const conv = FLOW_BOILING.kandlikarConvC1 * (Co ** FLOW_BOILING.kandlikarConvC2)
      * ((FLOW_BOILING.kandlikarFrFactor * Fr) ** c5)
      + FLOW_BOILING.kandlikarConvC3 * (Bo ** FLOW_BOILING.kandlikarC4) * props.F_fl;
    const nucleate = FLOW_BOILING.kandlikarNuclC1 * (Co ** FLOW_BOILING.kandlikarNuclC2)
      * ((FLOW_BOILING.kandlikarFrFactor * Fr) ** c5)
      + FLOW_BOILING.kandlikarNuclC3 * (Bo ** FLOW_BOILING.kandlikarC4) * props.F_fl;
    return hl * Math.max(conv, nucleate);
  }

  private static liquidAlpha(props: FlowBoilingProps): number | undefined {
    const x = FlowBoilingCorrelations.quality(props.x);
    if (!(props.G_kg_m2s > 0) || !(props.D_m > 0) || !(props.mu_l > 0) || !(props.lambda_l > 0)) {
      return undefined;
    }
    const Re = (props.G_kg_m2s * (1 - x) * props.D_m) / props.mu_l;
    const Pr = (props.mu_l * props.Cp_l) / props.lambda_l;
    if (!(Re > 0) || !(Pr > 0)) return undefined;
    const Nu = FLOW_BOILING.dittusCoeff
      * (Re ** FLOW_BOILING.dittusReExponent)
      * (Pr ** FLOW_BOILING.dittusPrExponent);
    return (Nu * props.lambda_l) / props.D_m;
  }

  private static froude(props: FlowBoilingProps): number {
    return (props.G_kg_m2s ** 2) / (props.rho_l ** 2 * props.g_m_s2 * props.D_m);
  }

  private static quality(x: number): number {
    return Math.min(FLOW_BOILING.qualityCeil, Math.max(FLOW_BOILING.qualityFloor, x));
  }
}
