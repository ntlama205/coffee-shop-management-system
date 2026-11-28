// Remembers which staff member is logged in.
// The login token is kept in localStorage and sent with every staff request (see services/api.js).
// On page load we ask the backend (/api/auth/me) whether the saved token is still valid.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService.js';
import { tokenStorage } from '../utils/storage.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(tokenStorage.get()));

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  // Check a saved token once when the app starts.
  useEffect(() => {
    if (!tokenStorage.get()) return;
    const controller = new AbortController();
    authService.me(controller.signal)
      .then(setUser)
      .catch((error) => {
        if (error.name === 'AbortError') return;
        // Only forget the token if the server rejected it, not because of a network blip.
        if (error.status === 401 || error.status === 403) logout();
      })
      .finally(() => {
        if (!controller.signal.aborted) setChecking(false);
      });
    return () => controller.abort();
  }, [logout]);

  // services/api.js fires this event when a staff request comes back 401.
  useEffect(() => {
    window.addEventListener('auth:expired', logout);
    return () => window.removeEventListener('auth:expired', logout);
  }, [logout]);

  const login = useCallback(async (username, password) => {
    const { token, user: loggedIn } = await authService.login(username, password);
    tokenStorage.set(token);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const value = useMemo(() => ({ user, checking, isStaff: user?.role === 'staff', login, logout }), [user, checking, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
