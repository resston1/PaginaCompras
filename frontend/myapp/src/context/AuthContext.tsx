import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { loginRequest, meRequest, logoutRequest, registerRequest } from "../services/auth";

export type User = { username: string };

type AuthContextType = {
  user: User | null;
  login: (username: string, password: string) => Promise<void> | void;
  logout: () => void;
  register: (params: { username: string; email: string; password: string }) => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);

  // Restaurar sesión desde cookie al cargar
  useEffect(() => {
    (async () => {
      try {
        const me = await meRequest();
        if (me) {
          setUser({ username: me.username });
          localStorage.setItem("auth:user", JSON.stringify({ username: me.username }));
        } else {
          setUser(null);
          localStorage.removeItem("auth:user");
        }
      } catch {
        setUser(null);
        localStorage.removeItem("auth:user");
      }
    })();
  }, []);

  const login = async (username: string, password: string) => {
    // Realiza la petición al backend, que setea la cookie httpOnly
    await loginRequest({ username, password });
    // Tras login, confirmar sesión desde backend
    const me = await meRequest();
    if (me) {
      const u: User = { username: me.username };
      setUser(u);
      localStorage.setItem("auth:user", JSON.stringify(u));
    }
  };

  /**
   * register
   * Registra un nuevo usuario. Por convención usamos POST /auth/register
   * con { username, email, password }. Si el backend setea cookie al registrar,
   * el usuario quedará logueado y podremos obtenerlo con /auth/me. Si no lo hace,
   * aquí podríamos encadenar un loginRequest.
   */
  const register = async ({ username, email, password }: { username: string; email: string; password: string }) => {
    await registerRequest({ username, email, password });
    // Intentar restaurar sesión inmediatamente después del registro
    // (si el backend generó cookie). Si no, podrías llamar a loginRequest aquí.
    const me = await meRequest();
    if (me) {
      const u: User = { username: me.username };
      setUser(u);
      localStorage.setItem("auth:user", JSON.stringify(u));
    }
  };

  const logout = () => {
    // Llamar al backend para eliminar cookie y limpiar estado local
    logoutRequest().catch(() => {});
    setUser(null);
    localStorage.removeItem("auth:user");
  };

  const value = useMemo(() => ({ user, login, logout, register }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
};
