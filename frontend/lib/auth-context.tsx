"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { authApi } from "@/services/api";

interface User {
  _id: string;
  name: string;
  email: string;
  role: "staff" | "secretariat" | "casemanager" | "admin";
  department: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isRole: (...roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

/**
 * AuthProvider — single source of truth for the current user.
 *
 * Auth is cookie-based (httpOnly). The browser sends the cookie automatically
 * because the api client is configured with `withCredentials: true`. The JS
 * side never reads or writes the token directly — it only reads `user` from
 * `/api/auth/me`, and clears it on logout via `/api/auth/logout`.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount, ask the server whether we have a valid session. If the cookie
  // is missing or invalid, /me returns 401, the api interceptor handles it,
  // and we land here with user = null.
  useEffect(() => {
    let cancelled = false;
    authApi
      .me()
      .then((res) => {
        if (!cancelled) setUser(res.data.user);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login(email, password);
    // Backend already set the httpOnly cookie. We just hold the user in state.
    setUser(res.data.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // even if the server call fails, clear local state
    }
    setUser(null);
    window.location.href = "/auth/login";
  }, []);

  const isRole = useCallback(
    (...roles: string[]) => !!user && roles.includes(user.role),
    [user]
  );

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
