import type { HtcParticleMaterial } from '../types/htc-particle-material.type';

const siliconCarbide: HtcParticleMaterial = {
  id: 'silicon_carbide',
  label: 'SiC',
  selection: {
    source: 'compound',
    id: 'silicon_carbide',
    label: 'SiC',
    formula: 'SiC',
    displayFormula: 'SiC',
    cas: '409-21-2',
  },
};

const alumina: HtcParticleMaterial = {
  id: 'electrocorundum',
  label: 'Alumina',
  selection: {
    source: 'compound',
    id: 'electrocorundum',
    label: 'Alumina',
    formula: 'Al2O3',
    displayFormula: 'Al2O3',
    cas: '1344-28-1',
  },
};

const quartz: HtcParticleMaterial = {
  id: 'quartz_(SiO2)',
  label: 'Quartz',
  selection: {
    source: 'compound',
    id: 'quartz_(SiO2)',
    label: 'Quartz',
    formula: 'SiO2',
    displayFormula: 'SiO2',
    cas: '14808-60-7',
  },
};

/** Preset fluidized-bed particles. Alumina is the electrocorundum catalogue record. */
export const HTC_PARTICLE_MATERIALS = {
  otherId: 'other',
  defaultId: quartz.id,
  defaultSelection: quartz.selection,
  items: [siliconCarbide, alumina, quartz],
} as const;
