import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch } from '../lib/api';

const AuthContext = createContext(null);
const USER_KEY = 'baali-user-v1';
const TOKEN_KEY = 'baali-token-v1';

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readJson(USER_KEY, null));
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(TOKEN_KEY) || '';
    } catch {
      return '';
    }
  });
  const [authReady, setAuthReady] = useState(false);
  const verifiedTokenRef = useRef('');

  useEffect(() => {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  }, [user]);

  useEffect(() => {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      setAuthReady(true);
      return;
    }
    if (verifiedTokenRef.current === token) {
      setAuthReady(true);
      return;
    }

    let cancelled = false;
    apiFetch('/api/auth/me', { token })
      .then((res) => {
        if (cancelled) return;
        const nextUser = res?.user || res?.data;
        if (nextUser) {
          setUser(nextUser);
          verifiedTokenRef.current = token;
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) {
          setToken('');
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setAuthReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const register = async ({ name, email, phone = '', password, termsAccepted = true }) => {
    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
          termsAccepted,
        }),
      });
      return {
        ok: true,
        requiresVerification: Boolean(res.requiresVerification),
        message: res.message,
      };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const verifyOtp = async ({ email, otp }) => {
    try {
      const res = await apiFetch('/api/auth/verify-email-otp', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase(), otp: String(otp).trim() }),
      });
      const nextUser = res?.user || res?.data;
      if (res?.token && nextUser) {
        verifiedTokenRef.current = res.token;
        setToken(res.token);
        setUser(nextUser);
      }
      return { ok: true, data: nextUser };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const resendOtp = async ({ email }) => {
    try {
      const res = await apiFetch('/api/auth/resend-email-otp', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      return { ok: true, message: res.message };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const login = async ({ email, password }) => {
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      const nextUser = res?.user || res?.data;
      if (res?.token && nextUser) {
        verifiedTokenRef.current = res.token;
        setToken(res.token);
        setUser(nextUser);
      }
      return { ok: true, user: nextUser };
    } catch (error) {
      return {
        ok: false,
        error: error.message,
        requiresVerification: Boolean(error.data?.requiresVerification),
      };
    }
  };

  const loginWithGoogle = async ({ credential, termsAccepted = true }) => {
    try {
      const res = await apiFetch('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ credential, termsAccepted }),
      });
      const nextUser = res?.user || res?.data;
      if (res?.token && nextUser) {
        verifiedTokenRef.current = res.token;
        setToken(res.token);
        setUser(nextUser);
      }
      return { ok: true, user: nextUser, isNewUser: Boolean(res?.isNewUser) };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  const logout = async () => {
    const activeToken = token;
    setToken('');
    setUser(null);
    verifiedTokenRef.current = '';
    try {
      localStorage.removeItem('baali-last-order');
    } catch {
      // ignore storage errors
    }
    if (activeToken) {
      await apiFetch('/api/auth/logout', { method: 'POST', token: activeToken }).catch(() => {});
    }
  };

  const value = useMemo(
    () => ({
      user,
      token,
      authReady,
      isAuthenticated: Boolean(user && token),
      isAdminOrStaff: Boolean(user && token && (user.role === 'admin' || user.role === 'staff')),
      register,
      verifyOtp,
      resendOtp,
      login,
      loginWithGoogle,
      logout,
    }),
    [user, token, authReady]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
