import { STANDARD_ATMOSPHERE_PA } from '../constants/standard-atmosphere.constants';

export function atmToPa(atm: number): number {
  return atm * STANDARD_ATMOSPHERE_PA;
}
