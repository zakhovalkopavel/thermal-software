import type { CorrelationInfo } from '../types/correlation-info.type';

/** Literature title for a correlation key; the key itself when the catalogue has no title. */
export function htcCorrelationTitle(
  name: string,
  catalogue: readonly Pick<CorrelationInfo, 'name' | 'title'>[],
): string {
  return catalogue.find((item) => item.name === name)?.title ?? name;
}
