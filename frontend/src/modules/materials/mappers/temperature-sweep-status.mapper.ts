import { TEMPERATURE_SWEEP } from '../constants/temperature-sweep.constants';
import type { TemperatureSweep } from '../types/temperature-sweep.type';
import type { TemperatureSweepStatus } from '../types/temperature-sweep-status.type';

const GRID_EPSILON = 1e-9;

function rangePointCount(from: number, to: number, step: number): number {
  const count = Math.floor((to - from) / step + GRID_EPSILON) + 1;
  const last = from + (count - 1) * step;
  return to - last > GRID_EPSILON ? count + 1 : count;
}

function formatStep(step: number, unitLabel: string): string {
  const rounded = Number(step.toPrecision(6));
  return `${rounded} ${unitLabel}`;
}

/** Caption under the sweep fields: point count, or auto-step warning when over the limit. */
export function toTemperatureSweepStatus(
  sweep: TemperatureSweep,
  maxPoints: number = TEMPERATURE_SWEEP.maxPoints,
): TemperatureSweepStatus | null {
  if (sweep.mode !== 'range') return null;

  const { from, to, step } = sweep;
  if (from === null || to === null || step === null) {
    return { text: 'Enter from, to and step.', severity: 'error' };
  }
  if (step <= 0) return { text: 'Step must be positive.', severity: 'error' };
  if (to < from) return { text: '"To" must not be below "from".', severity: 'error' };

  const unitLabel = sweep.unit === 'C' ? '°C' : 'K';
  const requested = rangePointCount(from, to, step);
  if (requested <= maxPoints) {
    return { text: `${requested} points`, severity: 'info' };
  }

  const adjustedStep = (to - from) / Math.max(maxPoints - 1, 1);
  return {
    text:
      `Step would give ${requested} points (limit ${maxPoints}). `
      + `Using step ${formatStep(adjustedStep, unitLabel)} instead (${maxPoints} points).`,
    severity: 'warning',
  };
}
