import { LeidenfrostWallClass } from '../enums/leidenfrost-wall-class.enum';

/**
 * Surface factor gamma of `Carbajo1985` Table 6, p. 44, for the wall metal itself.
 * Two printed values for one surface are averaged. The table does not name the state of the
 * carbon-steel rows; the smaller value is taken as clean (assumed).
 */
export const CARBAJO_SURFACE_GAMMA: Partial<Record<
  LeidenfrostWallClass, { clean: number; oxidized: number }
>> = {
  [LeidenfrostWallClass.Stainless]: { clean: 7.34, oxidized: (9.54 + 14.68) / 2 },
  [LeidenfrostWallClass.CarbonSteel]: { clean: 2.89, oxidized: 5.06 },
  [LeidenfrostWallClass.Copper]: { clean: (1.0 + 3.7) / 2, oxidized: 14.81 },
};
