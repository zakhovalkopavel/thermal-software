/**
 * Fully dissociated ion stoichiometry for Wang–Anderko single-salt evaluation.
 * Speciation is marked closed=false in the dataset; this map is the undissociated fallback.
 */
export const WANG_ANDERKO_SALT_IONS = {
  NaCl: [{ species: 'Na+', nu: 1 }, { species: 'Cl-', nu: 1 }],
  KCl: [{ species: 'K+', nu: 1 }, { species: 'Cl-', nu: 1 }],
  CaCl2: [{ species: 'Ca2+', nu: 1 }, { species: 'Cl-', nu: 2 }],
  MgCl2: [{ species: 'Mg2+', nu: 1 }, { species: 'Cl-', nu: 2 }],
  Na2CO3: [{ species: 'Na+', nu: 2 }, { species: 'CO32-', nu: 1 }],
  K2CO3: [{ species: 'K+', nu: 2 }, { species: 'CO32-', nu: 1 }],
  NaBr: [{ species: 'Na+', nu: 1 }, { species: 'Br-', nu: 1 }],
} as const;
