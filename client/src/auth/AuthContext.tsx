import { createContext, useContext, useState, type ReactNode } from "react";
import { api } from "../api/client";

export type Role = "STAFF" | "PATIENT";
type Auth = { role: Role | null; login: (email: string, password: string) => Promise<void>; logout: () => void };

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState(() => localStorage.getItem("role") as Role | null);

  const login = async (email: string, password: string) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("token", data.token);
    localStorage.setItem("role", data.role);
    setRole(data.role);
  };
  const logout = () => { localStorage.clear(); setRole(null); };

  return <AuthContext.Provider value={{ role, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext)!;
