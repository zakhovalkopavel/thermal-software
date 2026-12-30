import type { ComponentProps } from 'react';
import { useQuantityUnits } from '@/shared/units';
import type { Quantity } from '@/shared/units';
import { NumberField } from './NumberField';

type QuantityFieldProps = Omit<ComponentProps<typeof NumberField>, 'unit' | 'step'> & {
  quantity: Quantity;
};

/** Number field shown in the unit chosen for the application; value, min and max are in K or Pa. */
export function QuantityField({ quantity, value, onChange, min, max, ...rest }: QuantityFieldProps) {
  const unit = useQuantityUnits()[quantity];
  const shown = (canonical: number | undefined) => (canonical === undefined ? undefined : unit.toDisplay(canonical));
  return (
    <NumberField
      {...rest}
      unit={unit.symbol}
      value={value == null ? value : unit.toDisplay(value)}
      onChange={(next) => onChange(next === null ? null : unit.fromInput(next))}
      min={shown(min)}
      max={shown(max)}
    />
  );
}
