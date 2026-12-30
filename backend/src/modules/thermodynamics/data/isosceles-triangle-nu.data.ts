import type { IsoscelesTriangleNuRow } from '../types/isosceles-triangle-nu-row.type';

/**
 * Isosceles triangular duct fully developed laminar Nu versus apex angle 2φ.
 * RohsenowHartnettCho1998 Table 5.39. Equilateral 60° matches Table 5.56 n = 3.
 */
export const ISOSCELES_TRIANGLE_NU: ReadonlyArray<IsoscelesTriangleNuRow> = [
  { apexDeg: 0, nuT: 0.943, nuH1: 2.059 },
  { apexDeg: 7.15, nuT: 1.46, nuH1: 2.348 },
  { apexDeg: 10.00, nuT: 1.61, nuH1: 2.446 },
  { apexDeg: 14.25, nuT: 1.81, nuH1: 2.575 },
  { apexDeg: 20.00, nuT: 2.00, nuH1: 2.722 },
  { apexDeg: 28.07, nuT: 2.22, nuH1: 2.880 },
  { apexDeg: 30.00, nuT: 2.26, nuH1: 2.910 },
  { apexDeg: 36.87, nuT: 2.36, nuH1: 2.998 },
  { apexDeg: 40.00, nuT: 2.39, nuH1: 3.029 },
  { apexDeg: 50.00, nuT: 2.45, nuH1: 3.092 },
  { apexDeg: 53.13, nuT: 2.46, nuH1: 3.102 },
  { apexDeg: 60.00, nuT: 2.47, nuH1: 3.111 },
  { apexDeg: 67.38, nuT: 2.45, nuH1: 3.102 },
  { apexDeg: 70.00, nuT: 2.45, nuH1: 3.095 },
  { apexDeg: 80.00, nuT: 2.40, nuH1: 3.050 },
  { apexDeg: 90.00, nuT: 2.34, nuH1: 2.982 },
  { apexDeg: 120.00, nuT: 2.00, nuH1: 2.680 },
  { apexDeg: 126.87, nuT: 1.90, nuH1: 2.603 },
  { apexDeg: 150.00, nuT: 1.50, nuH1: 2.325 },
  { apexDeg: 151.93, nuT: 1.47, nuH1: 2.302 },
  { apexDeg: 180.00, nuT: 0.943, nuH1: 2.059 },
];
