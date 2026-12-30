import { NumberFieldGrid } from '../../components/NumberFieldGrid';
import type { NumberFieldSpec } from '../../types/number-field-spec.type';
import { htcDisplayFields } from './mappers/htc-display-fields.mapper';
import { htcDisplayToSi } from './mappers/htc-display-to-si.mapper';
import { htcDisplayValues } from './mappers/htc-display-values.mapper';
import type { HtcUnits } from './types/htc-units.type';

export function HtcNumberFieldGrid<K extends string>({
  fields,
  values,
  onChange,
  units,
  columns,
}: {
  fields: NumberFieldSpec<K>[];
  values: Record<K, number | null>;
  onChange: (key: K, value: number | null) => void;
  units: HtcUnits;
  columns?: number;
}) {
  return (
    <NumberFieldGrid
      fields={htcDisplayFields(fields, units)}
      values={htcDisplayValues(values, units)}
      onChange={(key, value) => onChange(key, htcDisplayToSi(key, value, units))}
      columns={columns}
    />
  );
}
