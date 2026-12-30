import { APP_SETTINGS_STORAGE } from '../constants/app-settings-storage.constants';
import { readStoredSettings } from '../mappers/read-stored-settings.mapper';
import type { AppSettings } from '../types/app-settings.type';

/**
 * The single copy of the display settings. Unit switches in forms write here, and every page reads
 * from here, so a change on one page applies to all of them. Kept in `localStorage`.
 */
class AppSettingsStore {
  private settings: AppSettings | null = null;
  private readonly listeners = new Set<() => void>();

  readonly get = (): AppSettings => {
    this.settings ??= readStoredSettings(AppSettingsStore.read());
    return this.settings;
  };

  readonly set = (patch: Partial<AppSettings>): void => {
    this.settings = { ...this.get(), ...patch };
    AppSettingsStore.write(this.settings);
    this.listeners.forEach((listener) => listener());
  };

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Storage can be blocked by the browser; the setting then lasts until the page is closed. */
  private static read(): string | null {
    try {
      return window.localStorage.getItem(APP_SETTINGS_STORAGE.key);
    } catch {
      return null;
    }
  }

  private static write(settings: AppSettings): void {
    try {
      const stored = { version: APP_SETTINGS_STORAGE.version, ...settings };
      window.localStorage.setItem(APP_SETTINGS_STORAGE.key, JSON.stringify(stored));
    } catch {
      // Not stored: see `read`.
    }
  }
}

export const appSettingsStore = new AppSettingsStore();
