import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { appSettingsStore } from '@/shared/settings';
import { OtherMaterialConstants } from './OtherMaterialConstants';
import { OtherMaterialResults } from './OtherMaterialResults';

const header = (name: string) => screen.queryByRole('columnheader', { name });

describe('other materials › results', () => {
  afterEach(() => appSettingsStore.set({ temperatureUnit: 'C', pressureUnit: 'bar' }));

  it('lists only the properties that have a value, without a note about missing ones', () => {
    render(<OtherMaterialResults name="aniline" phase="solid" rows={[{ T_K: 200, Cp_J_kgK: 1056 }]} />);
    expect(screen.getByText('Properties versus T (solid)')).toBeInTheDocument();
    expect(header('Cp, J/(kg·K)')).toBeInTheDocument();
    expect(screen.getByText('p').tagName).toBe('SUB');
    expect(header('λ, W/(m·K)')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('never lists a property that does not exist for the state', () => {
    render(<OtherMaterialResults name="x" phase="solid" rows={[{ T_K: 200, Cp_J_kgK: 1, sigma_N_m: 0.04 }]} />);
    expect(header('σ (surface tension), N/m')).not.toBeInTheDocument();
  });

  it('follows the temperature and pressure units after the calculation', () => {
    render(<OtherMaterialResults name="water" phase="liquid" rows={[{ T_K: 373.15, vaporPressure_Pa: 101325 }]} />);
    expect(header('T, °C')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '100' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '1.013' })).toBeInTheDocument();
    act(() => appSettingsStore.set({ temperatureUnit: 'K', pressureUnit: 'atm' }));
    expect(header('T, K')).toBeInTheDocument();
    expect(header('Psat, atm')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Psat, atm' }).querySelector('sub')?.textContent).toBe('sat');
    expect(screen.getByRole('cell', { name: '373.15' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '1' })).toBeInTheDocument();
  });

  it('names the state of each standard value and leaves ε/kB in K', () => {
    render(
      <OtherMaterialConstants
        constants={{
          id: 'x',
          common: { meltingPoint_K: 373.15 },
          gas: { epsilonToKb_K: 541.03 },
          liquid: {},
          solid: { density298_kg_m3: 1988 },
        }}
      />,
    );
    expect(screen.getByRole('row', { name: 'Tm (melting point) 100 °C' })).toBeInTheDocument();
    expect(screen.getByText('m').tagName).toBe('SUB');
    expect(screen.getByRole('row', { name: 'ε/kB (well depth, gas) 541.03 K' })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: 'ρ (density at 25 °C, solid) 1988 kg/m³' })).toBeInTheDocument();
  });
});
