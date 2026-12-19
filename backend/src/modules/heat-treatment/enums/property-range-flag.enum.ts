/**
 * Range flag returned with every predicted solution property.
 * See docs/plans/SOLUTION_PROPERTY_ALGORITHM.md §2.
 */
export enum PropertyRangeFlag {
  InRange = 'in_range',
  Extrapolated = 'extrapolated',
  Refused = 'refused',
}
