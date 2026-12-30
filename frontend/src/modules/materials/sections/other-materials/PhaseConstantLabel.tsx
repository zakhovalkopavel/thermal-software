import type { PhaseConstantLabelProps } from './types/phase-constant-label-props.type';

/** Abbreviation with subscript and superscript, then the short name: `T_m (melting point)`. */
export function PhaseConstantLabel({ symbol, subscript, superscript, name }: PhaseConstantLabelProps) {
  return (
    <>
      {symbol}
      {subscript ? <sub>{subscript}</sub> : null}
      {superscript ? <sup>{superscript}</sup> : null}
      {' '}
      ({name})
    </>
  );
}
