/**
 * Fully developed laminar duct Nu coefficients.
 * RohsenowHartnettCho1998 (5.232)–(5.233), Table 5.30, Table 5.39, Table 5.56.
 * (5.232) prints +0.548 α*^5; the minus sign matches the square-duct table value 2.970.
 */
export const DUCT_LAMINAR = {
  rectangleNuT: 7.541,
  rectangleNuTPoly: [1, -2.610, 4.970, -5.119, 2.702, -0.548] as const,
  rectangleNuH1: 8.235,
  rectangleNuH1Poly: [1, -2.0421, 3.0853, -2.4765, 1.0578, -0.1861] as const,
  platesBothNuT: 7.541,
  platesBothNuH: 8.235,
  platesOneNuT: 4.861,
  platesOneNuH: 5.385,
  equilateralNuT: 2.47,
  equilateralNuH1: 3.111,
  equilateralApexDeg: 60,
  annulusDefaultWallNote: 'Annulus heatedWall omitted; inner wall used.',
} as const;
