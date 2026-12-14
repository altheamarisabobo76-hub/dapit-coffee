import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "../api/endpoints.js";
import { TOKEN_KEY, USER_KEY } from "../api/client.js";

const AuthContext = createContext(null);

const readUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const persist = useCallback((auth) => {
    localStorage.setItem(TOKEN_KEY, auth.token);
    localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
    setToken(auth.token);
    setUser(auth.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const login = useCallback(
    async (credentials) => {
      const auth = await authApi.login(credentials);
      persist(auth);
      return auth;
    },
    [persist]
  );

  const register = useCallback(
    async (payload) => {
      const auth = await authApi.register(payload);
      persist(auth);
      return auth;
    },
    [persist]
  );

  const refreshUser = useCallback(async () => {
    const fresh = await authApi.me();
    setUser(fresh);
    localStorage.setItem(USER_KEY, JSON.stringify(fresh));
    return fresh;
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const fresh = await authApi.updateProfile(payload);
    setUser(fresh);
    localStorage.setItem(USER_KEY, JSON.stringify(fresh));
    return fresh;
  }, []);

  useEffect(() => {
    const handler = () => logout();
    window.addEventListener("dapit:unauthorized", handler);
    return () => window.removeEventListener("dapit:unauthorized", handler);
  }, [logout]);

  useEffect(() => {
    let cancelled = false;
    if (!token) {
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }
    setLoading(true);
    authApi
      .me()
      .then((fresh) => {
        if (cancelled) return;
        setUser(fresh);
        localStorage.setItem(USER_KEY, JSON.stringify(fresh));
      })
      .catch(() => {
        if (!cancelled) logout();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout,
      refreshUser,
      updateProfile,
      hasRole: (...roles) => Boolean(user && roles.flat().includes(user.role)),
    }),
    [user, token, loading, login, register, logout, refreshUser, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

export function roleHome(role) {
  if (role === "SYSTEM_ADMIN") return "/sysadmin";
  if (role === "ADMIN") return "/admin";
  if (["STAFF", "CASHIER", "BARISTA", "INVENTORY_STAFF"].includes(role)) return "/staff";
  return "/my-orders";
}
