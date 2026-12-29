import { useEffect, useRef, useState } from 'react';
import { InputAdornment, TextField } from '@mui/material';
import type { TextFieldProps } from '@mui/material';
import { NumberFieldText } from '../utils/number-field-text';

type NumberFieldProps = Omit<TextFieldProps, 'value' | 'onChange' | 'type'> & {
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  unit?: string;
  min?: number;
  max?: number;
  step?: number | 'any';
};

export function NumberField({
  value,
  onChange,
  unit,
  min,
  max,
  step = 'any',
  slotProps,
  onFocus,
  onBlur,
  ...rest
}: NumberFieldProps) {
  const [text, setText] = useState(() => NumberFieldText.display(value));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(NumberFieldText.display(value));
  }, [value]);

  return (
    <TextField
      {...rest}
      type="text"
      size={rest.size ?? 'small'}
      fullWidth={rest.fullWidth ?? true}
      value={text}
      onFocus={(event) => {
        focused.current = true;
        onFocus?.(event);
      }}
      onBlur={(event) => {
        focused.current = false;
        const parsed = NumberFieldText.parse(text);
        onChange(parsed);
        setText(NumberFieldText.display(parsed));
        onBlur?.(event);
      }}
      onChange={(event) => {
        const next = event.target.value;
        if (!NumberFieldText.accepts(next)) return;
        setText(next);
        if (next.trim() === '') {
          onChange(null);
          return;
        }
        if (NumberFieldText.incomplete(next)) return;
        onChange(NumberFieldText.parse(next));
      }}
      slotProps={{
        ...slotProps,
        htmlInput: { min, max, step, inputMode: 'decimal', ...slotProps?.htmlInput },
        input: unit ? { endAdornment: <InputAdornment position="end">{unit}</InputAdornment> } : undefined,
      }}
    />
  );
}
