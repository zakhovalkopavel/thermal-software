/**
 * Equation ids the Aseyev evaluators implement.
 * Salt groups are listed here only after `aseyev-methods` coefficient files exist.
 * A group in those files that is missing from this register fails the spec.
 * See docs/AUTHOR_CHECKPOINT_TESTS.md.
 */

export const ASEYEV_SURFACE_TENSION_EQUATIONS = ['5.4', '5.5'] as const;

export const ASEYEV_VAPOR_PRESSURE_EQUATIONS = ['3.2', '3.1', '2.32'] as const;

/** Table 3.1 formulas. Empty until the coefficient file is stored. */
export const ASEYEV_VAPOR_PRESSURE_GROUPS: readonly string[] = [];
