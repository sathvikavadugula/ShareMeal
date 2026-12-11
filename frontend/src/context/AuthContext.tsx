import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthUser, RegisterPayload } from '../types';
import {
  api,
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  setStoredAuth,
  setStoredUser,
} from '../services/api';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<string>;
  logout: () => void;
  refreshProfile: () => Promise<AuthUser | null>;
  updateCityLocally: (city: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const refreshProfile = useCallback(async (): Promise<AuthUser | null> => {
    const activeToken = getStoredToken();
    if (!activeToken) return null;
    try {
      const profile = await api.getProfile();
      const merged: AuthUser = {
        id: profile.id,
        name: `${profile.first_name} ${profile.last_name}`.trim(),
        email: profile.email,
        role: profile.role,
        city: profile.city,
        verified: profile.verified,
        org_name: profile.org_name,
        phone: profile.phone,
      };
      setUser(merged);
      setStoredUser(merged);
      return merged;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (token) {
      setIsLoading(true);
      refreshProfile().finally(() => setIsLoading(false));
    }
  }, [token, refreshProfile]);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      const res = await api.login(email, password);
      setStoredAuth(res.token, res.user);
      setToken(res.token);
      setUser(res.user);
      // Hydrate verification status & org details immediately
      try {
        const profile = await api.getProfile();
        const hydrated: AuthUser = {
          ...res.user,
          verified: profile.verified,
          org_name: profile.org_name,
          phone: profile.phone,
        };
        setStoredUser(hydrated);
        setUser(hydrated);
        return hydrated;
      } catch {
        return res.user;
      }
    },
    []
  );

  const register = useCallback(async (payload: RegisterPayload): Promise<string> => {
    const res = await api.register(payload);
    return res.message;
  }, []);

  const logout = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
  }, []);

  const updateCityLocally = useCallback((city: string) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, city };
      setStoredUser(updated);
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        register,
        logout,
        refreshProfile,
        updateCityLocally,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
