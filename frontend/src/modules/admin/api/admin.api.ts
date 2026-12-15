import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios';
import { api } from '@/shared/api/client';
import type { CmsPage } from '@/modules/cms/types/page.type';
import type { SiteSettings } from '@/modules/cms/types/site-settings.type';
import { ADMIN_AUTH_EVENTS } from '../constants/admin-auth-events.constants';
import { ADMIN_STORAGE_KEYS } from '../constants/admin-storage.constants';
import type { AdminTokenPair } from '../types/admin-token-pair.type';

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

const adminApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api/v1',
  headers: { 'Content-Type': 'application/json' },
});

let refreshInFlight: Promise<string | null> | null = null;

function clearAdminTokens(): void {
  localStorage.removeItem(ADMIN_STORAGE_KEYS.ACCESS_TOKEN);
  localStorage.removeItem(ADMIN_STORAGE_KEYS.REFRESH_TOKEN);
}

function storeAdminTokens(pair: AdminTokenPair): void {
  localStorage.setItem(ADMIN_STORAGE_KEYS.ACCESS_TOKEN, pair.accessToken);
  localStorage.setItem(ADMIN_STORAGE_KEYS.REFRESH_TOKEN, pair.refreshToken);
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem(ADMIN_STORAGE_KEYS.REFRESH_TOKEN);
  if (!refreshToken) {
    return null;
  }
  try {
    const { data } = await axios.post<AdminTokenPair>(
      `${adminApi.defaults.baseURL}/admin/auth/refresh`,
      { refreshToken },
      { headers: { 'Content-Type': 'application/json' } },
    );
    storeAdminTokens(data);
    return data.accessToken;
  } catch {
    clearAdminTokens();
    return null;
  }
}

adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem(ADMIN_STORAGE_KEYS.ACCESS_TOKEN);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

adminApi.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryableRequestConfig | undefined;
    if (error.response?.status !== 401 || !original || original._retry) {
      return Promise.reject(error);
    }

    const requestUrl = original.url ?? '';
    if (requestUrl.includes('/admin/auth/refresh')) {
      clearAdminTokens();
      window.dispatchEvent(new Event(ADMIN_AUTH_EVENTS.UNAUTHORIZED));
      return Promise.reject(error);
    }

    original._retry = true;
    if (!refreshInFlight) {
      refreshInFlight = refreshAccessToken().finally(() => {
        refreshInFlight = null;
      });
    }
    const accessToken = await refreshInFlight;
    if (!accessToken) {
      window.dispatchEvent(new Event(ADMIN_AUTH_EVENTS.UNAUTHORIZED));
      return Promise.reject(error);
    }
    original.headers.Authorization = `Bearer ${accessToken}`;
    return adminApi(original);
  },
);

export async function adminLogin(password: string): Promise<AdminTokenPair> {
  const { data } = await api.post<AdminTokenPair>('/admin/auth/login', {
    password,
  });
  return data;
}

export async function adminChangePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await adminApi.patch('/admin/auth/password', { currentPassword, newPassword });
}

export async function adminListPages(): Promise<CmsPage[]> {
  const { data } = await adminApi.get<CmsPage[]>('/admin/pages');
  return data;
}

export async function adminUpdatePage(
  path: string,
  payload: Partial<CmsPage>,
): Promise<CmsPage> {
  const { data } = await adminApi.patch<CmsPage>('/admin/pages', payload, {
    params: { path },
  });
  return data;
}

export async function adminGetSettings(): Promise<SiteSettings> {
  const { data } = await adminApi.get<SiteSettings>('/admin/site-settings');
  return data;
}

export async function adminUpdateSettings(
  payload: Partial<SiteSettings>,
): Promise<SiteSettings> {
  const { data } = await adminApi.patch<SiteSettings>('/admin/site-settings', payload);
  return data;
}

export { clearAdminTokens, storeAdminTokens };
