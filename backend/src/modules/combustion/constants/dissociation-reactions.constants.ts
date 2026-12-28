import { Species } from '../../thermodynamics/enums';
import { DissociationReactionId } from '../types/dissociation-reaction-id.type';

/**
 * Flame-product dissociation at chemical equilibrium.
 * rWGS replaces H2O ⇌ H2 + ½ O2 so the two O2-forming rows are not a near-null pair
 * when n(O2) is tiny; rCO2 + rWGS spans the same equilibrium as the plan's second step.
 * K is the thermodynamic constant at P°; Kp(P) follows from Δn.
 * NASA polynomials use the 1 bar standard state.
 */
export const DISSOCIATION_REACTIONS = {
  /** Standard-state pressure of the NASA Gibbs energies [Pa] */
  P_REF_PA: 100_000,
  IDS: ['rCO2', 'rWGS', 'rOH', 'rH', 'rO'] as const satisfies readonly DissociationReactionId[],
  /** Species whose mole numbers change in the five reactions */
  REACTING: [
    Species.CO2, Species.CO, Species.H2O, Species.H2, Species.O2, Species.OH, Species.H, Species.O,
  ] as const satisfies readonly Species[],
  /** Signed stoichiometry: products positive */
  NU: {
    rCO2: { [Species.CO2]: -1, [Species.CO]: 1, [Species.O2]: 0.5 },
    rWGS: { [Species.CO]: -1, [Species.H2O]: -1, [Species.CO2]: 1, [Species.H2]: 1 },
    rOH:  { [Species.H2O]: -1, [Species.H2]: 0.5, [Species.OH]: 1 },
    rH:   { [Species.H2]: -0.5, [Species.H]: 1 },
    rO:   { [Species.O2]: -0.5, [Species.O]: 1 },
  } as const satisfies Record<DissociationReactionId, Partial<Record<Species, number>>>,
  /** Newton on the five extents */
  MAX_ITERATIONS: 80,
  RESIDUAL_TOL: 1e-5,
  /** |Q/K − 1| convergence; ln-residual 1e-5 is too tight once majors are depleted */
  KP_REL_TOL: 1e-3,
  /**
   * Below this K the dissociated share is negligible next to mole amounts of order 1;
   * the undissociated feed is returned (low-T flame-solver bracket).
   */
  NEGLIGIBLE_K: 1e-12,
  /** Relative seed so a missing product species still has a defined ln Q */
  SEED_REL: 1e-12,
  /** Floor on mole numbers inside logarithms [mol] */
  MIN_MOLES: 1e-30,
  /** Line-search halvings when a Newton step would drive a species negative */
  LINE_SEARCH_HALVES: 20,
} as const;
