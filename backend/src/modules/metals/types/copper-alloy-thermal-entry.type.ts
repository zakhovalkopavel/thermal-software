import { RefKey } from '../../../common/thermal/enum/ref-key.enum';

/** Incropera Table A.1 row for a copper alloy or nichrome wall. */
export type CopperAlloyThermalEntry = {
  materialId: string;
  name: string;
  description: string;
  meltingPoint_K: number;
  density_kg_m3: number;
  thermalConductivity: Array<{ T_K: number; value: number }>;
  specificHeat: Array<{ T_K: number; value: number }>;
  ref: RefKey;
  page: number;
};
