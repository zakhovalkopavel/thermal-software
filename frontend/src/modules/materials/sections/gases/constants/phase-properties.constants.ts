import { PURE_GAS_PROPERTIES } from './pure-gas-properties.constants';

type PropertyDef = (typeof PURE_GAS_PROPERTIES)[number];
type PropertyKey = PropertyDef['key'];

const LIQUID_KEYS: ReadonlySet<PropertyKey> = new Set([
  'Cp_J_kgK',
  'molecularWeight_kg_mol',
  'mu_Pa_s',
  'nu_m2s',
  'rho_kg_m3',
  'lambda_WmK',
  'Pr',
]);

/** Property rows shown for a material phase (gas keeps the full pure-gas set). */
export function propertiesForPhase(phase: 'gas' | 'liquid' | undefined): readonly PropertyDef[] {
  if (phase === 'liquid') {
    return PURE_GAS_PROPERTIES.filter((property) => LIQUID_KEYS.has(property.key));
  }
  return PURE_GAS_PROPERTIES;
}
