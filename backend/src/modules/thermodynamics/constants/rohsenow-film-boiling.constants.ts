/**
 * Film-boiling coefficients from RohsenowHartnettCho1998 chapter 15.
 * Berenson (15.162); Hsu–Westwater turbulent (15.161); latent correction (15.158).
 */
export const ROHSENOW_FILM_BOILING = {
  berensonC: 0.425,
  berensonLatentC: 0.5,
  hsuWestwaterLatentC: 0.34,
  turbulentCoeff: 0.002,
  turbulentReExponent: 0.6,
  turbulentReMin: 800,
  turbulentReMax: 5000,
  filmReynoldsFactor: 4,
} as const;
