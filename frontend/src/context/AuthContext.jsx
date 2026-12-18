import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TOKEN_KEY, setUnauthorizedHandler } from '../services/api';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

/**
 * Holds the logged-in user for the whole app.
 * On first load, if a token is saved, it asks the backend who the user is (/auth/me).
 * "loading" stays true until that check finishes, so protected pages don't flash the login screen.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    // Any 401 from the API (expired/invalid token) logs the user out.
    setUnauthorizedHandler(logout);

    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }
    authService
      .fetchMe()
      .then(setUser)
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, [logout]);

  const saveSession = ({ token, user: u }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(u);
  };

  const login = async (credentials) => saveSession(await authService.loginUser(credentials));
  const register = async (data) => saveSession(await authService.registerUser(data));
  const updateUser = (u) => setUser(u);

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: !!user, login, register, logout, updateUser }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, loading, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
