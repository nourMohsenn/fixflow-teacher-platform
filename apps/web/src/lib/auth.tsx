'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthSessionResponse, AuthUserDTO, TenantDTO, UserRole } from '@fixflow/shared';
import { apiFetch, getStoredToken, setStoredToken } from './api';

interface AuthContextValue {
  user: AuthUserDTO | null;
  tenant: TenantDTO | null;
  loading: boolean;
  demoLogin: (role: UserRole, tenantSlug?: string) => Promise<AuthSessionResponse>;
  login: (phone: string, password: string, tenantSlug?: string) => Promise<AuthSessionResponse>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [tenant, setTenant] = useState<TenantDTO | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setTenant(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{ user: AuthUserDTO; tenant: TenantDTO }>('/api/auth/me');
      setUser(data.user);
      setTenant(data.tenant);
    } catch {
      setStoredToken(null);
      setUser(null);
      setTenant(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const demoLogin = useCallback(async (role: UserRole, tenantSlug = 'ahmed-samir') => {
    const data = await apiFetch<AuthSessionResponse>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role, tenantSlug }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    setTenant(data.tenant);
    return data;
  }, []);

  const login = useCallback(async (phone: string, password: string, tenantSlug = 'ahmed-samir') => {
    const data = await apiFetch<AuthSessionResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, password, tenantSlug }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    setTenant(data.tenant);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    setStoredToken(null);
    setUser(null);
    setTenant(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, tenant, loading, demoLogin, login, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
