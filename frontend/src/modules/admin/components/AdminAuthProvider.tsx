import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  adminLogin,
  clearAdminTokens,
  storeAdminTokens,
} from '../api/admin.api';
import { ADMIN_AUTH_EVENTS } from '../constants/admin-auth-events.constants';
import { ADMIN_STORAGE_KEYS } from '../constants/admin-storage.constants';
import { AdminAuthContext } from '../hooks/admin-auth-context';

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
