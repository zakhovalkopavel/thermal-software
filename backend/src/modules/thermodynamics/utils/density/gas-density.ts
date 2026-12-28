import { PHYSICAL_CONSTANTS } from '../../../../common/thermal/constants/physical.constants';
import { STANDARD_CONDITIONS } from '../../../../common/thermal/constants/standard-conditions.constants';
import { GAS_REGISTRY } from '../../../../common/thermal/compound/gas/registry';
import { CompoundValue } from '../../../../common/thermal/types/compound-value.type';
import { CompoundPropertyResolver } from '../../../../common/thermal/utils/compound-properties/compound-property-resolver';
import { GAS_DENSITY_SWITCH } from '../../constants/gas-density-switch.constants';
import { DensityModel } from '../../enums/density-model.enum';
import { Species } from '../../enums/species.enum';
import { PengRobinsonFluidParams } from '../../types/peng-robinson-fluid-params.type';
import { GasDensitySwitch } from './gas-density-switch';
import { HelmholtzDensity } from './helmholtz-density';
import { PengRobinson } from './peng-robinson';

/**
 * Gas mass density [kg/m³].
 * Auto switch: ideal gas → Peng–Robinson → Helmholtz, from T_r and P_r.
 * Refs: [CoolProp], [Poling5].
 */
export class GasDensity {
  /** Ideal-gas density ρ = P·M / (R·T) [kg/m³] (no validity check). */
  static ideal(
    M_kg_mol: number,
    T_K: number,
    P_Pa = STANDARD_CONDITIONS.PRESSURE_PA,
  ): number {
    return (P_Pa * M_kg_mol) / (PHYSICAL_CONSTANTS.GAS_CONSTANT_J_MOLK * T_K);
  }

  /**
   * Density for a compound. Composition fluids use the mixture switch,
   * except a Helmholtz request with a CoolProp key (Air).
   */
  static forCompound(
    compound: CompoundValue,
    T_K: number,
    P_Pa = STANDARD_CONDITIONS.PRESSURE_PA,
    model: DensityModel = DensityModel.Auto,
  ): number {
    if (compound.composition && Object.keys(compound.composition).length > 0) {
      if (model === DensityModel.Helmholtz && compound.coolpropKey) {
        return HelmholtzDensity.pureMassDensity(compound.coolpropKey, T_K, P_Pa);
      }
      return GasDensity.forMixture(
        compound.composition as Partial<Record<Species, number>>,
        T_K,
        P_Pa,
        model,
      );
    }
    return GasDensity.evaluatePure(compound, T_K, P_Pa, model);
  }

  /**
   * Mixture density. One remaining species is treated as a pure fluid.
   */
  static forMixture(
    moleFractions: Partial<Record<Species, number>>,
    T_K: number,
    P_Pa = STANDARD_CONDITIONS.PRESSURE_PA,
    model: DensityModel = DensityModel.Auto,
  ): number {
    const collected = GasDensity.collectMixture(moleFractions);
    if (collected.species.length === 0) return GasDensity.ideal(collected.M, T_K, P_Pa);
    if (collected.species.length === 1) {
      return GasDensity.evaluatePure(
        GAS_REGISTRY[collected.species[0]],
        T_K,
        P_Pa,
        model,
      );
    }
    const selected = GasDensitySwitch.select({
      Tr: collected.hasCriticals ? T_K / collected.TcMix : 0,
      Pr: collected.hasCriticals ? P_Pa / collected.PcMix : 0,
      hasCriticals: collected.hasCriticals,
      pureWater: false,
      allPengRobinson: collected.allPr,
      allCoolprop: collected.allCoolprop,
      requested: model,
      T_K,
      P_Pa,
    });
    return GasDensity.mixtureByModel(selected, collected, T_K, P_Pa);
  }

  private static evaluatePure(
    compound: CompoundValue,
    T_K: number,
    P_Pa: number,
    model: DensityModel,
  ): number {
    const pr = GasDensity.prParams(compound);
    const hasCriticals = compound.criticalTemperature !== undefined
      && compound.criticalTemperature > 0
      && compound.criticalPressure !== undefined
      && compound.criticalPressure > 0;
    if (!GasDensity.wellSuperheated(compound, T_K, P_Pa)) {
      return GasDensity.nearSaturationDensity(compound, T_K, P_Pa, model);
    }
    const selected = GasDensitySwitch.select({
      Tr: hasCriticals ? T_K / compound.criticalTemperature! : 0,
      Pr: hasCriticals ? P_Pa / compound.criticalPressure! : 0,
      hasCriticals,
      pureWater: GasDensity.isPureWater(compound),
      allPengRobinson: pr !== undefined,
      allCoolprop: Boolean(compound.coolpropKey),
      requested: model,
      T_K,
      P_Pa,
    });
    if (selected === DensityModel.Ideal) return GasDensity.ideal(compound.Mr, T_K, P_Pa);
    if (selected === DensityModel.PengRobinson) {
      return PengRobinson.pureMassDensity(pr!, T_K, P_Pa);
    }
    return HelmholtzDensity.pureMassDensity(compound.coolpropKey!, T_K, P_Pa);
  }

  private static mixtureByModel(
    selected: DensityModel,
    collected: ReturnType<typeof GasDensity.collectMixture>,
    T_K: number,
    P_Pa: number,
  ): number {
    if (selected === DensityModel.Ideal) {
      return GasDensity.ideal(collected.M, T_K, P_Pa);
    }
    if (selected === DensityModel.PengRobinson) {
      return PengRobinson.mixtureMassDensity(collected.prFluids, collected.ys, T_K, P_Pa);
    }
    return HelmholtzDensity.mixtureMassDensity(
      collected.coolpropKeys,
      collected.ys,
      T_K,
      P_Pa,
    );
  }

  private static collectMixture(moleFractions: Partial<Record<Species, number>>) {
    const species: Species[] = [];
    const ys: number[] = [];
    const coolpropKeys: string[] = [];
    const prFluids: PengRobinsonFluidParams[] = [];
    let M = 0;
    let ySum = 0;
    let TcMix = 0;
    let PcMix = 0;
    let allCoolprop = true;
    let allPr = true;
    let hasCriticals = true;

    for (const [sp, y] of Object.entries(moleFractions) as [Species, number][]) {
      if (!y || y <= 0) continue;
      const compound = GAS_REGISTRY[sp];
      if (!compound) {
        allCoolprop = false;
        allPr = false;
        hasCriticals = false;
        continue;
      }
      species.push(sp);
      ys.push(y);
      ySum += y;
      M += y * compound.Mr;
      if (compound.coolpropKey) coolpropKeys.push(compound.coolpropKey);
      else allCoolprop = false;
      const pr = GasDensity.prParams(compound);
      if (pr) prFluids.push(pr);
      else allPr = false;
      if (
        compound.criticalTemperature !== undefined && compound.criticalTemperature > 0
        && compound.criticalPressure !== undefined && compound.criticalPressure > 0
      ) {
        TcMix += y * compound.criticalTemperature;
        PcMix += y * compound.criticalPressure;
      } else {
        hasCriticals = false;
      }
    }

    return {
      species,
      ys,
      coolpropKeys,
      prFluids,
      M,
      TcMix: ySum > 0 ? TcMix / ySum : 0,
      PcMix: ySum > 0 ? PcMix / ySum : 0,
      allCoolprop: allCoolprop && coolpropKeys.length === species.length,
      allPr: allPr && prFluids.length === species.length,
      hasCriticals: hasCriticals && species.length > 0 && PcMix > 0 && TcMix > 0,
    };
  }

  private static isPureWater(compound: CompoundValue): boolean {
    return compound.coolpropKey === 'Water' || compound.chemicalFormula === 'H2O';
  }

  /**
   * When vapour pressure is on the compound, ideal gas and Peng–Robinson
   * require T ≥ T_sat(P) + 20 K. Registry gases omit that bucket; saturation
   * callers then request Helmholtz.
   */
  private static wellSuperheated(
    compound: CompoundValue,
    T_K: number,
    P_Pa: number,
  ): boolean {
    if (!compound.vaporPressure?.values.length) return true;
    const probeT = T_K - GAS_DENSITY_SWITCH.SUPERHEAT_MIN_K;
    if (!(probeT > 0)) return false;
    const psat = new CompoundPropertyResolver(compound).vaporPressureResult(probeT);
    return psat.validity.inRange
      && Number.isFinite(psat.value)
      && psat.value >= P_Pa;
  }

  private static nearSaturationDensity(
    compound: CompoundValue,
    T_K: number,
    P_Pa: number,
    model: DensityModel,
  ): number {
    if (model === DensityModel.Ideal || model === DensityModel.PengRobinson) {
      throw new Error(
        `Gas density refused: T=${T_K} K is within ${GAS_DENSITY_SWITCH.SUPERHEAT_MIN_K} K `
        + 'of saturation; use Helmholtz',
      );
    }
    if (!compound.coolpropKey) {
      throw new Error(
        'Gas density refused: near-saturation vapour requires a CoolProp Helmholtz fluid',
      );
    }
    return HelmholtzDensity.pureMassDensity(compound.coolpropKey, T_K, P_Pa);
  }

  private static prParams(compound: CompoundValue): PengRobinsonFluidParams | undefined {
    if (!PengRobinson.hasParams(compound)) return undefined;
    return {
      Mr: compound.Mr,
      Tc: compound.criticalTemperature!,
      Pc: compound.criticalPressure!,
      omega: compound.acentricFactor!,
    };
  }
}
