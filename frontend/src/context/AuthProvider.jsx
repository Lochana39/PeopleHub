import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/authApi';
import { onUnauthorized } from '../api/client';
import { tokenStore } from '../utils/tokenStore';
import { AuthContext } from './AuthContext';

export default function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  // While a saved token is being checked, pages show a loader instead of the login form.
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get()));

  const clearSession = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // After a page refresh: ask the server who this token belongs to.
  useEffect(() => {
    if (!tokenStore.get()) return undefined;

    let cancelled = false;
    authApi
      .me()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {
        if (!cancelled) clearSession();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  // Any 401 from the API: forget the session and go to the login page.
  useEffect(() => {
    onUnauthorized(() => {
      clearSession();
      navigate('/login', { replace: true, state: { reason: 'expired' } });
    });
    return () => onUnauthorized(null);
  }, [clearSession, navigate]);

  const login = useCallback(async (email, password) => {
    const result = await authApi.login(email, password);
    tokenStore.set(result.accessToken);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      /* the token is deleted either way */
    }
    clearSession();
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    const me = await authApi.me();
    setUser(me);
    return me;
  }, []);

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: Boolean(user), login, logout, refreshUser }),
    [user, loading, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}