import type { GeometryListEntry } from './geometry-list-entry.type';

/** Geometry catalogue row before `transferSide` is attached. */
export type GeometryCatalogueRow = Omit<GeometryListEntry, 'transferSide'>;
