import { useAuth } from "@/context/AuthContext";
import { useCallback } from "react";

const BASE_URL = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

export function useApi() {
  const { token } = useAuth();

  const request = useCallback(
    async (path: string, options: RequestInit = {}) => {
      const res = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options.headers || {}),
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      return data;
    },
    [token]
  );

  return { request };
}
