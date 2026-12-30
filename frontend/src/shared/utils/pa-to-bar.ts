import { BAR_PA } from '../constants/pressure.constants';

export function paToBar(pa: number): number {
  return pa / BAR_PA;
}
