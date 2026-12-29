import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HTC_UI } from './constants/htc-ui.constants';
import { HtcVelocitySlider } from './HtcVelocitySlider';

const RANGE = { from_m_s: 0.501, to_m_s: 10.1 };

describe('HtcVelocitySlider', () => {
  it('moves one velocity and reaches both ends of the range', () => {
    const onChange = vi.fn();
    render(<HtcVelocitySlider label="Flow velocity" values_m_s={[1.2]} range={RANGE} onChange={onChange} />);
    const handle = screen.getByRole('slider', { name: 'Flow velocity' });
    expect(screen.getByText('1.2 m/s')).toBeInTheDocument();
    fireEvent.change(handle, { target: { value: HTC_UI.velocitySliderSteps / 2 } });
    expect(onChange).toHaveBeenLastCalledWith([2.25]);
    fireEvent.change(handle, { target: { value: 0 } });
    expect(onChange).toHaveBeenLastCalledWith([0.501]);
    fireEvent.change(handle, { target: { value: HTC_UI.velocitySliderSteps } });
    expect(onChange).toHaveBeenLastCalledWith([10.1]);
  });

  it('moves one end of an interval and keeps the other', () => {
    const onChange = vi.fn();
    render(<HtcVelocitySlider label="Interval" values_m_s={[0.501, 10.1]} range={RANGE} onChange={onChange} />);
    fireEvent.change(screen.getByRole('slider', { name: 'Interval to' }), { target: { value: HTC_UI.velocitySliderSteps / 2 } });
    expect(onChange).toHaveBeenLastCalledWith([0.501, 2.25]);
  });

  it('is disabled until the range is known', () => {
    render(<HtcVelocitySlider label="Flow velocity" values_m_s={[1.2]} range={undefined} onChange={vi.fn()} />);
    expect(screen.getByRole('slider', { name: 'Flow velocity' })).toBeDisabled();
  });
});
