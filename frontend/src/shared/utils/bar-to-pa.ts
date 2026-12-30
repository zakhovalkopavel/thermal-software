import { BAR_PA } from '../constants/pressure.constants';

export function barToPa(bar: number): number {
  return bar * BAR_PA;
}
