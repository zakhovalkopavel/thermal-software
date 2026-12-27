import { MOLERUS } from '../constants/molerus.constants';
import { FluidizedBedProps } from '../types/fluidized-bed-props.type';

/** Molerus wall-to-bed Nu, RohsenowHartnettCho1998 Table 13.3 eq. 13.3.3. Stateless. */
export class MolerusNusselt {
  static nusselt(props: FluidizedBedProps): number | undefined {
    const slip = props.U_m_s - props.U_mf_m_s;
    if (!(slip > 0) || !(props.U_mf_m_s > 0) || !(props.d_p_m > 0)) return undefined;
    if (!(props.rho_p > props.rho_g) || !(props.lambda_p > 0) || !(props.Cp_p > 0)) return undefined;
    const L = (props.mu_g / Math.sqrt(props.g_m_s2 * (props.rho_p - props.rho_g))) ** (2 / 3);
    const Ar = (props.d_p_m ** 3) * props.g_m_s2 * (props.rho_p - props.rho_g) * props.rho_g
      / (props.mu_g ** 2);
    if (!(Ar < MOLERUS.arMax) || !(L > 0)) return undefined;
    const Pr = (props.mu_g * props.Cp_g) / props.lambda_g;
    const A = MOLERUS.aPrefactor
      * ((slip / props.U_mf_m_s) ** (1 / 3))
      * (((props.rho_p * props.Cp_p) / (props.lambda_p * props.g_m_s2)) ** (1 / 3))
      / slip;
    const B = MOLERUS.bPrefactor * ((1 - props.alpha_mf) ** 2)
      * Math.sqrt(props.rho_g / (props.rho_p - props.rho_g));
    const C = ((((props.rho_p * props.Cp_p) / (props.lambda_p * props.g_m_s2)) ** (1 / 3)) * slip) ** 2
      * (props.U_mf_m_s / slip);
    const E = ((props.rho_g / (props.rho_p - props.rho_g)) ** (1 / 3))
      / (1 + MOLERUS.eSlipCoeff * (props.U_mf_m_s / slip));
    const particle = (MOLERUS.particleCoeff * (1 - props.alpha_mf) / (1 + A))
      / (1 + (props.lambda_p / (2 * props.Cp_p * props.mu_g)) * (1 + B * C));
    const NuL = particle + MOLERUS.gasCoeff * (Pr ** (1 / 3)) * E;
    return NuL * props.d_p_m / L;
  }
}
