/**
 * Solid–liquid / vapour–liquid branch of a water–salt phase diagram.
 * Hydrate names beyond the fixed ice/boiling tokens are stored as free strings
 * on the dataset record when a source names them.
 */
export enum SolutionPhaseBranch {
  Boiling = 'boiling',
  Ice = 'ice',
}
