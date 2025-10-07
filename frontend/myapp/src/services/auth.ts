// src/services/auth.ts
export type LoginParams = {
  username: string;
  password: string;
};

// Base URL del backend obtenida desde variable de entorno Vite.
// Nota: Mantenemos el mismo enfoque que en `src/services/products.ts`.
const RAW_BASE = import.meta.env.VITE_API_BASE_URL as string | undefined;

function ensureBaseUrl() {
  if (!RAW_BASE) {
    throw new Error(
      "VITE_API_BASE_URL no está configurada. Crea un archivo .env y define VITE_API_BASE_URL=http://127.0.0.1:8000"
    );
  }
  return RAW_BASE.replace(/\/$/, ""); // remover trailing slash si existe
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    // Intentar parsear error del backend; si no, devolver texto plano
    try {
      const data = await res.json();
      // FastAPI suele devolver {detail: "mensaje"}
      if (data?.detail) throw new Error(String(data.detail));
      throw new Error(JSON.stringify(data));
    } catch (_) {
      const text = await res.text().catch(() => "");
      throw new Error(text || `Error HTTP ${res.status}`);
    }
  }
  // Si es 204 No Content, evitar res.json()
  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

export async function loginRequest({ username, password }: LoginParams): Promise<void> {
  const base = ensureBaseUrl();
  const body = new URLSearchParams();
  body.set("username", username);
  body.set("password", password);
  // OAuth2PasswordRequestForm admite otros campos como scope, pero no son necesarios aquí

  const res = await fetch(`${base}/auth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
    credentials: "include", // importante para recibir la cookie httpOnly del backend
  });

  if (!res.ok) {
    let message = "Error al iniciar sesión";
    try {
      const data = await res.json();
      if (data?.detail) message = data.detail;
    } catch (_) {}
    throw new Error(message);
  }
  // Si todo ok, el backend setea la cookie. La respuesta puede ser {message: "Login successful"}.
}

export type MeResponse = {
  id: number;
  username: string;
  email: string;
  role: string;
};

export async function meRequest(): Promise<MeResponse | null> {
  const base = ensureBaseUrl();
  const res = await fetch(`${base}/auth/me`, {
    credentials: "include",
  });
  if (res.status === 401) return null;
  if (!res.ok) {
    throw new Error("Error obteniendo el usuario actual");
  }
  return res.json();
}

export async function logoutRequest(): Promise<void> {
  const base = ensureBaseUrl();
  const res = await fetch(`${base}/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error("Error cerrando sesión");
  }
}

// Tipos y función para Registro de usuario
export type RegisterParams = {
  username: string;
  email: string;
  password: string;
};

/**
 * registerRequest
 * Envía una petición de registro al backend. Por convención usamos
 * POST /auth/register con cuerpo JSON { username, email, password }.
 *
 * IMPORTANTE: Si tu backend expone otra ruta o firma, ajusta aquí.
 * - Si el backend setea cookie al registrar, el usuario quedará logueado.
 * - Si no, luego de registrar puedes llamar a loginRequest.
 */
export async function registerRequest(params: RegisterParams): Promise<{ message?: string } | void> {
  const base = ensureBaseUrl();
  const res = await fetch(`${base}/users/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include", // por si el backend setea cookie de sesión tras registro
    body: JSON.stringify(params),
  });
  // Reutilizar el handler común para lanzar errores legibles
  return handleResponse(res);
}
