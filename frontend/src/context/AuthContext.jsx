import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(Boolean(getStoredToken()));

  useEffect(() => {
    let active = true;
    const token = getStoredToken();
    if (!token) {
      setLoadingAuth(false);
      return;
    }

    api
      .me()
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        setStoredToken('');
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoadingAuth(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await api.login(credentials);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api.register(payload);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    setStoredToken('');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loadingAuth,
        isEngineer: user?.role === 'engineer',
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
