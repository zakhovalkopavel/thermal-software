/**
 * Gas-density model request.
 * `auto` applies the Tr/Pr switch: ideal gas → Peng–Robinson → Helmholtz.
 */
export enum DensityModel {
  Auto = 'auto',
  Ideal = 'ideal',
  PengRobinson = 'pengRobinson',
  Helmholtz = 'helmholtz',
}
