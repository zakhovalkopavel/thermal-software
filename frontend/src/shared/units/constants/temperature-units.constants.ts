import type { TemperatureUnit } from '@/shared/settings/types/temperature-unit.type';
import { celsiusToKelvin } from '@/shared/utils/celsius-to-kelvin';
import type { UnitScale } from '../types/unit-scale.type';

export const TEMPERATURE_UNITS: Record<TemperatureUnit, UnitScale> = {
  C: { symbol: '°C', factor: 1, offset: celsiusToKelvin(0) },
  K: { symbol: 'K', factor: 1, offset: 0 },
};
