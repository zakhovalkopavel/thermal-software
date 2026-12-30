import type { PhasePropertyLabelProps } from './types/phase-property-label-props.type';

/** Property symbol with a subscript when it has one: `C_p`, `P_sat`. */
export function PhasePropertyLabel({ symbol, subscript, name }: PhasePropertyLabelProps) {
  return (
    <>
      {symbol}
      {subscript ? <sub>{subscript}</sub> : null}
      {name ? ` (${name})` : null}
    </>
  );
}
