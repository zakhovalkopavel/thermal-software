import type { AppSettings } from '@/shared/settings/types/app-settings.type';
import { PRESSURE_UNITS } from '../constants/pressure-units.constants';
import { TEMPERATURE_UNITS } from '../constants/temperature-units.constants';
import type { QuantityUnit } from '../types/quantity-unit.type';
import type { QuantityUnits } from '../types/quantity-units.type';
import type { UnitScale } from '../types/unit-scale.type';

/** Removes the floating-point tail of a conversion (1273.15 − 273.15 = 1000.0000000000001). */
const CONVERSION_DIGITS = 12;

function toQuantityUnit({ symbol, factor, offset }: UnitScale): QuantityUnit {
  const clean = (value: number) => Number(value.toPrecision(CONVERSION_DIGITS));
  return {
    symbol,
    toDisplay: (canonical) => clean((canonical - offset) / factor),
    fromInput: (display) => clean(display * factor + offset),
  };
}

/** Conversions of every quantity for the given settings. */
export function toQuantityUnits({ temperatureUnit, pressureUnit }: AppSettings): QuantityUnits {
  const temperature = TEMPERATURE_UNITS[temperatureUnit];
  return {
    temperature: toQuantityUnit(temperature),
    temperatureDelta: toQuantityUnit({ ...temperature, offset: 0 }),
    pressure: toQuantityUnit(PRESSURE_UNITS[pressureUnit]),
  };
}
