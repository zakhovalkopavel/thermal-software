import { kelvinToCelsius } from '@/shared/utils/kelvin-to-celsius';
import type { NumberFieldSpec } from '../../../types/number-field-spec.type';
import { HTC_UI } from '../constants/htc-ui.constants';
import type { HtcUnits } from '../types/htc-units.type';
import { htcPressureUnitLabel } from './htc-pressure-unit-label.mapper';
import { htcTemperatureUnitLabel } from './htc-temperature-unit-label.mapper';
import { paToHtcPressure } from './pa-to-htc-pressure.mapper';

/** Relabel temperature and pressure fields for the selected HTC units. */
export function htcDisplayFields<K extends string>(
  fields: NumberFieldSpec<K>[],
  units: HtcUnits,
): NumberFieldSpec<K>[] {
  return fields.map((field) => {
    if (field.key.endsWith('_K') || field.unit === 'K') {
      return {
        ...field,
        unit: htcTemperatureUnitLabel(units.temperature),
        min: displayTemperatureLimit(field.min, units.temperature),
        max: displayTemperatureLimit(field.max, units.temperature),
      };
    }
    if (field.key.endsWith('_Pa') || field.unit === 'Pa') {
      const defaultPressure = paToHtcPressure(HTC_UI.defaultPressurePa, units.pressure);
      return {
        ...field,
        unit: htcPressureUnitLabel(units.pressure),
        helperText: field.helperText?.includes('Default')
          ? `Default ${defaultPressure} ${htcPressureUnitLabel(units.pressure)}`
          : field.helperText,
      };
    }
    return field;
  });
}

function displayTemperatureLimit(
  kelvin: number | undefined,
  unit: HtcUnits['temperature'],
): number | undefined {
  if (kelvin === undefined) return undefined;
  return unit === 'C' ? kelvinToCelsius(kelvin) : kelvin;
}
