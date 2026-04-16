import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState, AppStateStatus, Platform } from "react-native";
import { secureDelete, secureGet, secureSet } from "@/services/secureStorage";

export interface User {
  farmer_id: number;
  username: string;
  full_name: string;
  email: string;
  phone?: string;
  role: "farmer" | "admin";
  is_active: number;
  last_login?: string;
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  resetInactivityTimer: () => void;
}

interface RegisterData {
  username: string;
  full_name: string;
  email: string;
  phone?: string;
  password: string;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const BASE_URL = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

// Auto-logout after 30 minutes of inactivity (mobile only)
const INACTIVITY_MS = 30 * 60 * 1000;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  // ── Restore session from secure storage ──────────────────────────────────
  useEffect(() => {
    const restore = async () => {
      try {
        const storedToken = await secureGet("auth_token");
        const storedUser = await secureGet("auth_user");
        if (storedToken && storedUser) {
          // Basic JWT expiry check (decode without verifying signature)
          const parts = storedToken.split(".");
          if (parts.length === 3) {
            const payload = JSON.parse(atob(parts[1]));
            if (payload.exp && payload.exp * 1000 < Date.now()) {
              await secureDelete("auth_token");
              await secureDelete("auth_user");
              setIsLoading(false);
              return;
            }
          }
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } catch {
        // Corrupted storage — clear it
        await secureDelete("auth_token");
        await secureDelete("auth_user");
      } finally {
        setIsLoading(false);
      }
    };
    restore();
  }, []);

  // ── Auto-logout on inactivity (native only) ───────────────────────────────
  const doLogout = useCallback(async () => {
    await secureDelete("auth_token");
    await secureDelete("auth_user");
    setToken(null);
    setUser(null);
  }, []);

  const resetInactivityTimer = useCallback(() => {
    if (Platform.OS === "web") return;
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    inactivityTimer.current = setTimeout(() => {
      if (token) doLogout();
    }, INACTIVITY_MS);
  }, [token, doLogout]);

  useEffect(() => {
    if (!token || Platform.OS === "web") return;
    resetInactivityTimer();
    return () => {
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    };
  }, [token, resetInactivityTimer]);

  // Auto-logout when app is backgrounded for a long time
  useEffect(() => {
    if (Platform.OS === "web") return;
    let backgroundedAt: number | null = null;

    const sub = AppState.addEventListener("change", (nextState: AppStateStatus) => {
      if (appState.current === "active" && nextState === "background") {
        backgroundedAt = Date.now();
      } else if (nextState === "active" && backgroundedAt) {
        const elapsed = Date.now() - backgroundedAt;
        if (elapsed > INACTIVITY_MS && token) {
          doLogout();
        } else {
          resetInactivityTimer();
        }
        backgroundedAt = null;
      }
      appState.current = nextState;
    });

    return () => sub.remove();
  }, [token, doLogout, resetInactivityTimer]);

  // ── Auth actions ──────────────────────────────────────────────────────────
  const login = useCallback(async (username: string, password: string) => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: username.trim().toLowerCase(), password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Login failed");
    await secureSet("auth_token", data.token);
    await secureSet("auth_user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  }, []);

  const register = useCallback(async (regData: RegisterData) => {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...regData, username: regData.username.trim().toLowerCase() }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Registration failed");
    await secureSet("auth_token", data.token);
    await secureSet("auth_user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    await doLogout();
  }, [doLogout]);

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, login, register, logout, resetInactivityTimer }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
