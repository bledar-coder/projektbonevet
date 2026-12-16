import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { api, getToken, setToken, UNAUTHORIZED_EVENT } from '../lib/api.js';
import { useToast } from './ToastContext.jsx';

const USER_KEY = 'cm_user';
const AuthContext = createContext(null);

function readCachedUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export function AuthProvider({ children }) {
  const toast = useToast();
  const [user, setUser] = useState(() => (getToken() ? readCachedUser() : null));
  const [initializing, setInitializing] = useState(() => !!getToken());
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const clearSession = useCallback(() => {
    setToken(null);
    writeCachedUser(null);
    setUser(null);
  }, []);

  // Refresh the cached user (and validate the stored token) on first load.
  useEffect(() => {
    if (!getToken()) {
      setInitializing(false);
      return undefined;
    }

    let cancelled = false;

    api('/auth/me')
      .then(({ user: freshUser }) => {
        if (cancelled) return;
        setUser(freshUser);
        writeCachedUser(freshUser);
      })
      .catch((err) => {
        if (!cancelled && (err.status === 401 || err.status === 404)) {
          clearSession();
        }
      })
      .finally(() => {
        if (!cancelled) setInitializing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  // Any API call that gets a 401 with an expired token logs the user out.
  useEffect(() => {
    const onUnauthorized = () => {
      if (userRef.current) {
        toast.info('Your session has expired. Please log in again.');
      }
      clearSession();
    };

    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [clearSession, toast]);

  const login = useCallback(({ token, user: nextUser }) => {
    setToken(token);
    writeCachedUser(nextUser);
    setUser(nextUser);
    setInitializing(false);
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      initializing,
      login,
      logout,
      isAuthenticated: !!user,
      isAdmin: !!user?.is_admin
    }),
    [user, initializing, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
