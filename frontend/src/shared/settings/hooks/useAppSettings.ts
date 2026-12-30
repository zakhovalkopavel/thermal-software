import { useSyncExternalStore } from 'react';
import { appSettingsStore } from '../store/app-settings.store';
import type { AppSettings } from '../types/app-settings.type';

/** Current display settings; the component re-renders when they change anywhere. */
export function useAppSettings(): AppSettings {
  return useSyncExternalStore(appSettingsStore.subscribe, appSettingsStore.get);
}
