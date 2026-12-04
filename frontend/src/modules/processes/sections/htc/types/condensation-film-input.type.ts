import type { CondensationFilmKey } from './condensation-film-key.type';

/** Optional nested film overrides sent as `condensation` on the dimensionless request. */
export type CondensationFilmInput = Partial<Record<CondensationFilmKey, number>>;
