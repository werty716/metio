import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  api,
  refreshSession,
  setAccessToken,
  type ApiUser,
  type MessageResult,
} from '../lib/api';

type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

interface AuthContextValue {
  user: ApiUser | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<void>;
  register: (input: {
    email: string;
    password: string;
    displayName: string;
  }) => Promise<MessageResult>;
  logout: () => Promise<void>;
  updateProfile: (input: {
    displayName?: string;
    avatarColor?: string;
  }) => Promise<void>;
  forgotPassword: (email: string) => Promise<MessageResult>;
  resetPassword: (token: string, password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  useEffect(() => {
    let active = true;

    void (async () => {
      const restored = await refreshSession();
      if (!active) return;
      if (restored) {
        setUser(restored.user);
        setStatus('authenticated');
      } else {
        setStatus('anonymous');
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.login(email, password);
    setAccessToken(result.accessToken);
    setUser(result.user);
    setStatus('authenticated');
  }, []);

  const register = useCallback(
    async (input: { email: string; password: string; displayName: string }) =>
      api.register(input),
    [],
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setAccessToken(null);
      setUser(null);
      setStatus('anonymous');
    }
  }, []);

  const updateProfile = useCallback(
    async (input: { displayName?: string; avatarColor?: string }) => {
      const updated = await api.updateProfile(input);
      setUser(updated);
    },
    [],
  );

  const forgotPassword = useCallback(
    (email: string) => api.forgotPassword(email),
    [],
  );

  const resetPassword = useCallback(
    async (token: string, password: string) => {
      await api.resetPassword(token, password);
    },
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      login,
      register,
      logout,
      updateProfile,
      forgotPassword,
      resetPassword,
    }),
    [
      user,
      status,
      login,
      register,
      logout,
      updateProfile,
      forgotPassword,
      resetPassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
