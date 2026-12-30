/**
 * Copper-alloy and nichrome walls from Incropera 2011 Table A.1.
 * Density and the 300 K properties are the printed 300 K columns.
 * Other knots are the printed k and cp columns. Phosphor gear bronze
 * prints no cp away from 300 K.
 *
 * Commercial bronze, phosphor gear bronze and cartridge brass: printed p. 983.
 * Nichrome: printed p. 985.
 */

import { RefKey } from '../../../common/thermal/enum/ref-key.enum';
import { CopperAlloyThermalEntry } from '../types/copper-alloy-thermal-entry.type';

export const COPPER_ALLOY_THERMAL: CopperAlloyThermalEntry[] = [
  {
    materialId: 'commercial_bronze',
    name: 'Commercial bronze',
    description: '90% Cu, 10% Al',
    meltingPoint_K: 1293,
    density_kg_m3: 8800,
    thermalConductivity: [
      { T_K: 200, value: 42 },
      { T_K: 300, value: 52 },
      { T_K: 400, value: 52 },
      { T_K: 600, value: 59 },
    ],
    specificHeat: [
      { T_K: 200, value: 785 },
      { T_K: 300, value: 420 },
      { T_K: 400, value: 460 },
      { T_K: 600, value: 545 },
    ],
    ref: RefKey.Incropera2011,
    page: 983,
  },
  {
    materialId: 'phosphor_gear_bronze',
    name: 'Phosphor gear bronze',
    description: '89% Cu, 11% Sn',
    meltingPoint_K: 1104,
    density_kg_m3: 8780,
    thermalConductivity: [
      { T_K: 200, value: 41 },
      { T_K: 300, value: 54 },
      { T_K: 400, value: 65 },
      { T_K: 600, value: 74 },
    ],
    specificHeat: [{ T_K: 300, value: 355 }],
    ref: RefKey.Incropera2011,
    page: 983,
  },
  {
    materialId: 'cartridge_brass',
    name: 'Cartridge brass',
    description: '70% Cu, 30% Zn',
    meltingPoint_K: 1188,
    density_kg_m3: 8530,
    thermalConductivity: [
      { T_K: 100, value: 75 },
      { T_K: 200, value: 95 },
      { T_K: 300, value: 110 },
      { T_K: 400, value: 137 },
      { T_K: 600, value: 149 },
    ],
    specificHeat: [
      { T_K: 200, value: 360 },
      { T_K: 300, value: 380 },
      { T_K: 400, value: 395 },
      { T_K: 600, value: 425 },
    ],
    ref: RefKey.Incropera2011,
    page: 983,
  },
  {
    materialId: 'nichrome',
    name: 'Nichrome',
    description: '80% Ni, 20% Cr',
    meltingPoint_K: 1672,
    density_kg_m3: 8400,
    thermalConductivity: [
      { T_K: 300, value: 12 },
      { T_K: 400, value: 14 },
      { T_K: 600, value: 16 },
      { T_K: 800, value: 21 },
    ],
    specificHeat: [
      { T_K: 300, value: 420 },
      { T_K: 400, value: 480 },
      { T_K: 600, value: 525 },
      { T_K: 800, value: 545 },
    ],
    ref: RefKey.Incropera2011,
    page: 985,
  },
];
