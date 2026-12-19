import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  adminLogin,
  clearAdminTokens,
  ensureFreshAdminAccessToken,
  storeAdminTokens,
} from '../api/admin.api';
import { ADMIN_AUTH_EVENTS } from '../constants/admin-auth-events.constants';
import { ADMIN_STORAGE_KEYS } from '../constants/admin-storage.constants';
import { ADMIN_TOKEN_REFRESH } from '../constants/admin-token-refresh.constants';
import { AdminAuthContext } from '../hooks/admin-auth-context';
import { AdminTokenRefreshTick } from '../utils/admin-token-refresh-tick';

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(ADMIN_STORAGE_KEYS.ACCESS_TOKEN),
  );

  const login = useCallback(async (password: string) => {
    const pair = await adminLogin(password);
    storeAdminTokens(pair);
    setToken(pair.accessToken);
  }, []);

  const logout = useCallback(() => {
    clearAdminTokens();
    setToken(null);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      setToken(null);
    };
    window.addEventListener(ADMIN_AUTH_EVENTS.UNAUTHORIZED, onUnauthorized);
    return () => {
      window.removeEventListener(ADMIN_AUTH_EVENTS.UNAUTHORIZED, onUnauthorized);
    };
  }, []);

  useEffect(() => {
    const hasSession =
      Boolean(token) ||
      Boolean(localStorage.getItem(ADMIN_STORAGE_KEYS.REFRESH_TOKEN));
    if (!hasSession) {
      return;
    }
    return AdminTokenRefreshTick.start(async () => {
      const next = await ensureFreshAdminAccessToken();
      setToken(next);
    }, ADMIN_TOKEN_REFRESH.TICK_INTERVAL_MS);
  }, [token]);

  const value = useMemo(
    () => ({
      token,
      isAuthenticated: Boolean(token),
      login,
      logout,
    }),
    [token, login, logout],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}
