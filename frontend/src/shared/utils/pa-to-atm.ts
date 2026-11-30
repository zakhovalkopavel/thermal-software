import { STANDARD_ATMOSPHERE_PA } from '../constants/standard-atmosphere.constants';

export function paToAtm(pa: number): number {
  return pa / STANDARD_ATMOSPHERE_PA;
}
