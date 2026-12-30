import { VdiM5Fluidization } from '../../../../src/modules/thermodynamics/utils/vdi-m5-fluidization';
import { VdiM5ParticleNusselt } from '../../../../src/modules/thermodynamics/utils/vdi-m5-particle-nusselt';
import { VdiM5GasFluidizedNusselt } from '../../../../src/modules/thermodynamics/utils/vdi-m5-gas-fluidized-nusselt';
import { VdiM5LiquidFluidizedNusselt } from '../../../../src/modules/thermodynamics/utils/vdi-m5-liquid-fluidized-nusselt';
import { MolerusNusselt } from '../../../../src/modules/thermodynamics/utils/molerus-nusselt';
import { FluidizedBedProps } from '../../../../src/modules/thermodynamics/types/fluidized-bed-props.type';
import { MOLERUS } from '../../../../src/modules/thermodynamics/constants/molerus.constants';
import { VDI_M5_FLUIDIZED } from '../../../../src/modules/thermodynamics/constants/vdi-m5-fluidized.constants';

const example3: FluidizedBedProps = {
  d_p_m: 0.003, rho_g: 1183, mu_g: 2.41e-3, lambda_g: 0.545, Cp_g: 3081,
  rho_p: 2500, Cp_p: 0, lambda_p: 0, alpha_mf: 0.4, U_m_s: 0.1, U_mf_m_s: 0.0213,
  U_t_m_s: 0.251, U_mf_supplied: false, voidage: 0.803, g_m_s2: VDI_M5_FLUIDIZED.example3Gravity_m_s2,
  liquid: true, T_K: 293.15, P_Pa: 101325,
};

const example2Base = {
  rho_g: 8.14, mu_g: 40.5e-6, lambda_g: 0.110, Cp_g: 2.38e3, rho_p: 1400, Cp_p: 1500,
  lambda_p: 1e6, alpha_mf: 0.5, U_m_s: 0.2, U_mf_m_s: 0.05, U_t_m_s: 2, U_mf_supplied: false,
  g_m_s2: 9.81, liquid: false, T_K: 1073.15, P_Pa: 40e5, molarMass_kg_mol: 0.018, C_A: 3.62,
  emissivity: 0.9,
};

describe('VDI M5 and Molerus fluidized-bed checkpoints', () => {
  it('matches M5 Example 3 hydrodynamics', () => {
    const Ar = VdiM5Fluidization.archimedes(0.003, 1183, 2500, 2.41e-3, 9.81);
    expect(Ar).toBeCloseTo(71051, -1);
    const Re_mf = VdiM5Fluidization.reynoldsMf(Ar, 0.4);
    expect(Re_mf).toBeCloseTo(31.4, 1);
    const u_mf = VdiM5Fluidization.velocity(Re_mf, 2.41e-3, 1183, 0.003);
    expect(u_mf).toBeCloseTo(0.0213, 4);
    const Re_t = VdiM5Fluidization.reynoldsT(Ar)!;
    expect(Re_t).toBeCloseTo(369.9, 1);
    const u_t = VdiM5Fluidization.velocity(Re_t, 2.41e-3, 1183, 0.003);
    expect(u_t).toBeCloseTo(0.251, 3);
  });

  it('matches M5 Example 3 maximum after the ψ_opt denominator note', () => {
    const opt = VdiM5LiquidFluidizedNusselt.optimum(example3)!;
    expect(opt.n).toBeCloseTo(2.691, 3);
    expect(opt.psiOpt).toBeCloseTo(0.803, 3);
    const Nu = VdiM5LiquidFluidizedNusselt.maxNusselt(example3)!;
    expect(Nu).toBeCloseTo(17.1, 1);
    expect((Nu * example3.lambda_g) / example3.d_p_m).toBeCloseTo(3106, -1);
  });

  it('matches the M5 particle example Nu = 41.32', () => {
    const Nu = VdiM5ParticleNusselt.nusselt(3180, 0.69)!;
    expect(Nu).toBeCloseTo(41.32, 1);
    expect(VdiM5ParticleNusselt.alpha(Nu, 0.029, 0.006)).toBeCloseTo(200, 0);
  });

  it('records M5 Example 2 gas convection against the printed cells', () => {
    const diameters = [50e-6, 100e-6, 200e-6, 500e-6];
    const printedG = [54.9, 77.6, 109.8, 173.6];
    const computed = diameters.map((d) => {
      const props = { ...example2Base, d_p_m: d, voidage: 0.6 } as FluidizedBedProps;
      return VdiM5GasFluidizedNusselt.gasAlpha(props)!;
    });
    computed.forEach((value, i) => {
      expect(value).toBeGreaterThan(printedG[i]);
      expect(value - printedG[i]).toBeLessThan(0.8);
    });
    const steam = { ...example2Base, d_p_m: 100e-6, voidage: 0.667 } as FluidizedBedProps;
    const alphaR = VdiM5GasFluidizedNusselt.radiationAlpha({ ...steam, T_surface_K: undefined })!;
    expect(alphaR).toBeGreaterThan(247);
  });

  it('evaluates Molerus eq. 13.3.3 with the printed inverse A and gas K', () => {
    const bed: FluidizedBedProps = {
      d_p_m: 0.001, rho_g: 1.2, mu_g: 1.8e-5, lambda_g: 0.026, Cp_g: 1005,
      rho_p: 2500, Cp_p: 800, lambda_p: 1.5, alpha_mf: 0.45, U_m_s: 0.2, U_mf_m_s: 0.05,
      U_t_m_s: 8, U_mf_supplied: true, voidage: 0.5, g_m_s2: 9.80665, liquid: false,
      T_K: 300, P_Pa: 101325,
    };
    const slip = bed.U_m_s - bed.U_mf_m_s;
    const group = ((bed.rho_p * bed.Cp_p) / (bed.lambda_g * bed.g_m_s2)) ** (1 / 3);
    const A = MOLERUS.aPrefactor / (((slip / bed.U_mf_m_s) ** (1 / 3)) * group * slip);
    expect(A).toBeGreaterThan(0);
    // Hand value of the printed formula: L = [μ/(√g(ρ_p − ρ_g))]^(2/3) = 1.7426 µm, hL/K = 0.02741.
    expect(MolerusNusselt.nusselt(bed)).toBeCloseTo(15.7299, 3);
    expect(MolerusNusselt.nusselt({ ...bed, liquid: true })).toBeUndefined();
  });
});
