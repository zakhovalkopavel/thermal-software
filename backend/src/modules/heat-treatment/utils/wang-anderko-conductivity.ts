import { WANG_ANDERKO_ION_CHARGE } from '../constants/wang-anderko-ion-charge.constants';
import { WANG_ANDERKO_SALT_IONS } from '../constants/wang-anderko-salt-ions.constants';
import { SolutionDataModel } from '../types/solution-data-model.type';
import { SolutionDataSpeciesRow } from '../types/solution-data-species-row.type';
import { SolutionMolality } from './solution-molality';

/**
 * Wang–Anderko 2012 thermal conductivity for a fully dissociated single salt.
 * λ_H2O is supplied by the caller (CompoundPropertyResolver / Magomedov water).
 * Ion-pair speciation is not solved (`speciation.closed` is false in the dataset).
 */
export class WangAnderkoConductivity {
  static singleSalt(
    solute: string,
    massFraction: number,
    temperatureK: number,
    pressureBar: number,
    waterLambda: number,
    model: SolutionDataModel,
  ): number | undefined {
    const ions = WANG_ANDERKO_SALT_IONS[solute as keyof typeof WANG_ANDERKO_SALT_IONS];
    if (!ions || !(waterLambda > 0)) return undefined;
    const molality = SolutionMolality.fromMassFraction(solute, massFraction);
    if (molality === undefined) return undefined;
    const moleFractions = WangAnderkoConductivity.moleFractions(molality, ions);
    if (!moleFractions) return undefined;
    const K = model.constants?.KPerK ?? 0.023;
    const T0 = model.constants?.referenceTemperatureK ?? 273.15;
    const P0 = model.constants?.referencePressureBar ?? 1;
    let deltaS = 0;
    for (const [species, xi] of Object.entries(moleFractions)) {
      const ion = (model.ions ?? []).find((row) => row.species === species);
      if (!ion) return undefined;
      const alpha1 = ion.alpha1 ?? 0;
      const alpha2 = ion.alpha2 ?? 0;
      deltaS += xi * (alpha1 + alpha2 * Math.exp(-K * (temperatureK - T0)));
    }
    const ix = WangAnderkoConductivity.ionicStrength(moleFractions);
    const fractions = WangAnderkoConductivity.chargeFractions(moleFractions);
    let deltaSS = 0;
    for (const pair of model.conductivityPairs ?? []) {
      if (!pair.i || !pair.j) continue;
      const fi = fractions[pair.i];
      const fj = fractions[pair.j];
      if (fi === undefined || fj === undefined) continue;
      const beta = WangAnderkoConductivity.beta(
        pair,
        ix,
        temperatureK,
        pressureBar,
        T0,
        P0,
      );
      deltaSS += fi * fj * beta;
      if (pair.i !== pair.j) deltaSS += fj * fi * beta;
    }
    const value = waterLambda + deltaS + deltaSS;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  private static moleFractions(
    molality: number,
    ions: ReadonlyArray<{ species: string; nu: number }>,
  ): Record<string, number> | undefined {
    const waterMoles = 1;
    let soluteIons = 0;
    for (const ion of ions) soluteIons += ion.nu * molality;
    // molality is mol/kg water; treat 1 kg water = 55.508 mol.
    const nWater = 55.508;
    const total = nWater + soluteIons;
    if (!(total > 0)) return undefined;
    const out: Record<string, number> = {};
    for (const ion of ions) {
      out[ion.species] = (ion.nu * molality) / total;
    }
    void waterMoles;
    return out;
  }

  private static ionicStrength(moleFractions: Record<string, number>): number {
    let sum = 0;
    for (const [species, xi] of Object.entries(moleFractions)) {
      const z = WANG_ANDERKO_ION_CHARGE[species] ?? 0;
      sum += z * z * xi;
    }
    return 0.5 * sum;
  }

  private static chargeFractions(moleFractions: Record<string, number>): Record<string, number> {
    let denom = 0;
    const scaled: Record<string, number> = {};
    for (const [species, xi] of Object.entries(moleFractions)) {
      const z = Math.abs(WANG_ANDERKO_ION_CHARGE[species] ?? 0);
      const weight = xi / Math.max(1, z);
      scaled[species] = weight;
      denom += weight;
    }
    const out: Record<string, number> = {};
    if (!(denom > 0)) return out;
    for (const [species, weight] of Object.entries(scaled)) {
      out[species] = weight / denom;
    }
    return out;
  }

  private static beta(
    pair: SolutionDataSpeciesRow,
    ix: number,
    temperatureK: number,
    pressureBar: number,
    t0: number,
    p0: number,
  ): number {
    const term = (
      b0: number | undefined,
      bT: number | undefined,
      bP: number | undefined,
    ): number => {
      const base = b0 ?? 0;
      const temp = bT ?? 0;
      const press = bP ?? 0;
      return base * Math.exp(temp * (temperatureK - t0)) + press * (pressureBar - p0);
    };
    const beta1 = term(pair.beta10, pair.beta1T, pair.beta1P);
    const beta2 = term(pair.beta20, pair.beta2T, pair.beta2P);
    const beta3 = pair.beta30 ?? 0;
    const beta0 = pair.beta0 ?? 0;
    return beta1 + beta2 * ix ** 2 + beta3 * Math.exp(beta0 * ix);
  }
}
