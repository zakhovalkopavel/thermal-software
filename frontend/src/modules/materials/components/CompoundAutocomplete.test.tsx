import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CompoundAutocomplete } from './CompoundAutocomplete';
import type { CompoundSelection } from '../types/compound-selection.type';

vi.mock('../hooks/useGasList', () => ({ useGasList: () => ({ data: [], isLoading: false, error: null }) }));
vi.mock('../hooks/useCompoundSearch', () => ({ useCompoundSearch: () => ({ data: [], isFetching: false, error: null }) }));

const liquid = (id: string, formula: string): CompoundSelection => ({
  source: 'compound', id, label: id, formula, displayFormula: formula, cas: null,
});
const suggestions = [liquid('water', 'H2O'), liquid('acetone', 'C3H6O')];

describe('CompoundAutocomplete suggestions', () => {
  it('lists them under their heading before a query and returns the chosen one', () => {
    const onChange = vi.fn();
    render(<CompoundAutocomplete value={null} onChange={onChange} includeRegistry={false} liquidsOnly suggestions={suggestions} suggestionsLabel="Measured" />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByText('Measured')).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(2);
    fireEvent.click(screen.getByText('acetone'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ id: 'acetone' }));
  });

  it('still lists them all when a compound is already chosen', () => {
    render(<CompoundAutocomplete value={suggestions[0]} onChange={vi.fn()} includeRegistry={false} liquidsOnly suggestions={suggestions} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getAllByRole('option')).toHaveLength(2);
  });
});
