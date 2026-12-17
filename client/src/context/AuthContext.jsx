import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api from '../api/axios.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [loading, setLoading] = useState(true);
  const requestVersion = useRef(0);

  const setUser = useCallback((nextUser) => {
    requestVersion.current += 1;
    setUserState(nextUser);
    setLoading(false);
  }, []);

  const refreshUser = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    try {
      const response = await api.get('/auth/me');
      const currentUser = response.data?.data?.user ?? null;
      if (version === requestVersion.current) setUserState(currentUser);
      return currentUser;
    } catch {
      if (version === requestVersion.current) setUserState(null);
      return null;
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    const version = ++requestVersion.current;
    let loggedOut = true;
    try {
      await api.post('/auth/logout');
    } catch {
      loggedOut = false;
    } finally {
      if (version === requestVersion.current) {
        setUserState(null);
        setLoading(false);
      }
    }
    return loggedOut;
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: Boolean(user), setUser, refreshUser, logout }),
    [user, loading, setUser, refreshUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside an AuthProvider.');
  return context;
}
