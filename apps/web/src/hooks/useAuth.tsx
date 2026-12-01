import { useCallback, useEffect, useState } from 'react';
import {
  API_ENDPOINTS,
  apiGet,
  apiPost,
  clearToken,
  getToken,
  setToken,
} from '../lib/api';

interface User {
  id: number;
  email: string;
  name: string;
  provider: string;
}

type AuthResult = { ok: true } | { ok: false; error: string };

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkAuth = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const response = await apiGet(API_ENDPOINTS.AUTH.USER);
      if (response.ok) {
        setUser(await response.json());
      } else {
        // 401 => token invalid/expired; drop it so we don't keep retrying.
        if (response.status === 401) clearToken();
        setUser(null);
      }
    } catch {
      setError('Failed to check authentication');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const authenticate = async (url: string, body: unknown): Promise<AuthResult> => {
    try {
      const response = await apiPost(url, body);
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.token) {
        return { ok: false, error: data.error || 'Something went wrong' };
      }
      setToken(data.token);
      setUser(data.user);
      setError(null);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Cannot reach the server. Please try again.' };
    }
  };

  const login = (email: string, password: string) =>
    authenticate(API_ENDPOINTS.AUTH.LOGIN, { email, password });

  const register = (name: string, email: string, password: string) =>
    authenticate(API_ENDPOINTS.AUTH.REGISTER, { name, email, password });

  const logout = async () => {
    try {
      await apiPost(API_ENDPOINTS.AUTH.LOGOUT);
    } catch {
      /* stateless JWT: clearing the token is what matters */
    }
    clearToken();
    setUser(null);
  };

  return {
    user,
    loading,
    error,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    refreshAuth: checkAuth,
  };
};
