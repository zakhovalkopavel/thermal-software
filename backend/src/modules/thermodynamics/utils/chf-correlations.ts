import { CHF } from '../constants/chf.constants';
import { ChfGeometry } from '../enums/chf-geometry.enum';
import { ChfProps } from '../types/chf-props.type';

/** Pool-boiling CHF and minimum flux. Stateless. */
export class ChfCorrelations {
  static saturated(
    geometry: ChfGeometry,
    props: ChfProps,
    length_m: number | undefined,
  ): { q: number; K: number; warning?: string } | undefined {
    const K = ChfCorrelations.kFactor(geometry, props, length_m);
    if (K === undefined) return undefined;
    const q = ChfCorrelations.zuberForm(K.K, props);
    if (q === undefined) return undefined;
    return { q, K: K.K, warning: K.warning };
  }

  /** Ivey–Morris subcooled CHF. `ratioCap` limits the ratio to saturated CHF; omit it for pure water. */
  static withSubcooling(
    qSat: number,
    props: ChfProps,
    deltaT_sub_K: number,
    ratioCap?: number,
  ): number {
    if (!(deltaT_sub_K > 0) || !(props.h_fg > 0) || !(props.rho_v > 0)) return qSat;
    const Ja = (props.rho_l * props.Cp_l * deltaT_sub_K) / (props.rho_v * props.h_fg);
    const ratio = 1 + CHF.iveyMorrisCoeff * (props.rho_v / props.rho_l) ** CHF.iveyDensityExponent * Ja;
    return qSat * (ratioCap === undefined ? ratio : Math.min(ratio, ratioCap));
  }

  static minimumFlux(props: ChfProps): number | undefined {
    const { rho_l, rho_v, sigma, h_fg, g_m_s2 } = props;
    if (!(rho_l > rho_v) || !(sigma > 0) || !(h_fg > 0) || !(g_m_s2 > 0)) return undefined;
    const bracket = (g_m_s2 * sigma * (rho_l - rho_v)) / ((rho_l + rho_v) ** 2);
    if (!(bracket > 0)) return undefined;
    return CHF.berensonMinFluxC * rho_v * h_fg * (bracket ** 0.25);
  }

  private static kFactor(
    geometry: ChfGeometry,
    props: ChfProps,
    length_m: number | undefined,
  ): { K: number; warning?: string } | undefined {
    if (geometry === ChfGeometry.LargePlate) {
      return { K: CHF.lienhardPlateK, warning: ChfCorrelations.plateWarning(props, length_m) };
    }
    if (length_m === undefined || !(length_m > 0)) return undefined;
    const Rstar = length_m * Math.sqrt((props.g_m_s2 * (props.rho_l - props.rho_v)) / props.sigma);
    if (!(Rstar >= CHF.cylinderMinR)) return undefined;
    if (Rstar > CHF.cylinderLargeR) return { K: CHF.lienhardCylinderLargeK };
    return { K: CHF.lienhardCylinderSmallCoeff / (Rstar ** 0.25) };
  }

  private static zuberForm(K: number, props: ChfProps): number | undefined {
    const { rho_l, rho_v, sigma, h_fg, g_m_s2 } = props;
    if (!(rho_l > rho_v) || !(rho_v > 0) || !(sigma > 0) || !(h_fg > 0)) return undefined;
    return K * Math.sqrt(rho_v) * h_fg * ((sigma * g_m_s2 * (rho_l - rho_v)) ** 0.25);
  }

  private static plateWarning(props: ChfProps, length_m: number | undefined): string | undefined {
    const notes: string[] = [];
    const Vi = (props.rho_l * props.sigma ** 0.75)
      / (props.mu_l * props.g_m_s2 ** 0.25 * (props.rho_l - props.rho_v) ** 0.75);
    if (Vi < CHF.viscosityNumberMin) {
      notes.push(`Viscosity number Vi=${Vi.toFixed(0)} is below ${CHF.viscosityNumberMin}`);
    }
    if (length_m !== undefined && length_m > 0) {
      const Lmin = CHF.plateSizeFactor / Math.sqrt((props.g_m_s2 * (props.rho_l - props.rho_v)) / props.sigma);
      if (length_m < Lmin) notes.push(`Plate size ${length_m} m is below the large-plate limit ${Lmin.toFixed(4)} m`);
    }
    return notes.length ? notes.join('; ') : undefined;
  }
}
