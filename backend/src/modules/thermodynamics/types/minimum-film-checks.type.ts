import { MinimumFilmCheck } from './minimum-film-check.type';

/** Minimum-film temperatures returned together by the check service. */
export type MinimumFilmChecks = {
  berenson: MinimumFilmCheck;
  henry: MinimumFilmCheck;
  iloeje: MinimumFilmCheck;
  groeneveldStewart: MinimumFilmCheck;
  petersonBajorek: MinimumFilmCheck;
};
