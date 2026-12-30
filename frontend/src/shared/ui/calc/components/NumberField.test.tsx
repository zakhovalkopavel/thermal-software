import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { NumberField } from './NumberField';

function Harness() {
  const [value, setValue] = useState<number | null>(null);
  return <NumberField label="Radius" unit="m" value={value} onChange={setValue} />;
}

describe('NumberField', () => {
  it('keeps a typed decimal point while a dimension is entered', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const field = screen.getByLabelText('Radius');
    await user.type(field, '0.02');
    expect(field).toHaveValue('0.02');
  });
});
