import type { PressureUnit } from './pressure-unit.type';
import type { TemperatureUnit } from './temperature-unit.type';

/** Display units of the whole application. Requests and API data are always in K and Pa. */
export type AppSettings = {
  temperatureUnit: TemperatureUnit;
  pressureUnit: PressureUnit;
};
