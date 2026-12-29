import { describe, expect, it } from 'vitest';
import { HTC_FIELDS } from '../constants/htc-fields.constants';
import { fluidizedMediumFields } from './fluidized-medium-fields.mapper';

describe('htc › fluidized-medium-fields', () => {
  it('shows the allowed range on the velocity field', () => {
    const fields = fluidizedMediumFields({ U_mf_m_s: 0.68042, U_t_m_s: 11.9256 });
    expect(fields.find((field) => field.key === 'w_m_s')?.helperText).toBe('Fluidized from 0.6804 to 11.93 m/s');
    expect(fields.map((field) => field.key)).toEqual(HTC_FIELDS.fluidizedMedium.map((field) => field.key));
  });

  it('keeps the plain fields until the range is known', () => {
    expect(fluidizedMediumFields(undefined)).toBe(HTC_FIELDS.fluidizedMedium);
  });
});
