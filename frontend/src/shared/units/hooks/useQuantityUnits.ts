import { useMemo } from 'react';
import { useAppSettings } from '@/shared/settings/hooks/useAppSettings';
import { toQuantityUnits } from '../mappers/to-quantity-units.mapper';
import type { QuantityUnits } from '../types/quantity-units.type';

/** Conversions for the current unit setting; the object changes only when the setting does. */
export function useQuantityUnits(): QuantityUnits {
  const settings = useAppSettings();
  return useMemo(() => toQuantityUnits(settings), [settings]);
}
