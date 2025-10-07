// Navbar.tsx
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Navbar.css";

const Navbar: React.FC = () => {
  // Control de visibilidad del modal
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  // Modo actual del modal: "login" o "register"
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  // Estados generales de envío y error
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // Autenticación: ahora también recibimos register desde el contexto
  const { user, login, logout, register } = useAuth();

  // Abrir modal en modo login
  const openLogin = () => {
    setAuthMode("login");
    setIsLoginOpen(true);
  };
  // Abrir modal en modo registro
  const openRegister = () => {
    setAuthMode("register");
    setIsLoginOpen(true);
  };
  const closeLogin = () => setIsLoginOpen(false);

  // Maneja envío del formulario de inicio de sesión
  const handleSubmit: React.FormEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const fd = new FormData(e.currentTarget);
      const username = String(fd.get("username") || "");
      const password = String(fd.get("password") || "");
      await login(username, password);
      setIsLoginOpen(false);
    } catch (err: any) {
      setErrorMsg(err?.message || "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
    }
  };

  // Maneja envío del formulario de registro con validación básica
  const handleRegisterSubmit: React.FormEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const fd = new FormData(e.currentTarget);
      const username = String(fd.get("username") || "").trim();
      const email = String(fd.get("email") || "").trim();
      const password = String(fd.get("password") || "");
      const confirm = String(fd.get("confirm") || "");

      // Validaciones simples en cliente
      if (!username || !email || !password) {
        throw new Error("Todos los campos son obligatorios");
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        throw new Error("Email no es válido");
      }
      if (password.length < 6) {
        throw new Error("La contraseña debe tener al menos 6 caracteres");
      }
      if (password !== confirm) {
        throw new Error("Las contraseñas no coinciden");
      }

      await register({ username, email, password });
      // Si el backend setea cookie en registro, ya quedará logueado y cerraremos el modal
      setIsLoginOpen(false);
    } catch (err: any) {
      setErrorMsg(err?.message || "No se pudo registrar el usuario");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <nav className="navbar">
        {/* Logo o título */}
        <div className="logo"></div>

        {/* Links de navegación */}
        <div className="links">
          <Link to="/" className="link">Inicio</Link>
          <Link to="/about" className="link">Acerca</Link>
          <Link to="/contact" className="link">Contacto</Link>
          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ color: "#fff" }}>Hola, {user.username}</span>
              <button type="button" onClick={logout} className="link-button">Cerrar sesión</button>
            </div>
          ) : (
            // Mostrar ambas opciones cuando no hay usuario: Login y Registro
            <div style={{ display: "flex", gap: 10 }}>
              <button type="button" onClick={openLogin} className="link-button">Iniciar sesión</button>
              <button type="button" onClick={openRegister} className="link-button">Registrarse</button>
            </div>
          )}
        </div>
      </nav>

      {isLoginOpen && (
        <div className="modal-overlay" onClick={closeLogin}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              {/* Pestañas simples para alternar entre Login y Registro */}
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <button
                  className="link-button"
                  aria-pressed={authMode === "login"}
                  onClick={() => setAuthMode("login")}
                  disabled={loading}
                >
                  Iniciar sesión
                </button>
                <span style={{ opacity: 0.5 }}>|</span>
                <button
                  className="link-button"
                  aria-pressed={authMode === "register"}
                  onClick={() => setAuthMode("register")}
                  disabled={loading}
                >
                  Registrarse
                </button>
              </div>
              <button onClick={closeLogin} className="close-button" aria-label="Cerrar">×</button>
            </div>
            {/* Render condicional de formulario según el modo */}
            {authMode === "login" ? (
              <form onSubmit={handleSubmit} style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
                {errorMsg && (
                  <div className="error-box" role="alert" aria-live="assertive">{errorMsg}</div>
                )}
                <label className="form-label">
                  Usuario o Email
                  <input type="text" name="username" required placeholder="tu_usuario" className="form-input" disabled={loading} />
                </label>
                <label className="form-label">
                  Contraseña
                  <input type="password" name="password" required placeholder="********" className="form-input" disabled={loading} />
                </label>

                <div className="form-actions">
                  <button type="button" onClick={closeLogin} className="btn-secondary" disabled={loading}>Cancelar</button>
                  <button type="submit" className="btn-primary" disabled={loading}>{loading ? "Entrando..." : "Entrar"}</button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
                {errorMsg && (
                  <div className="error-box" role="alert" aria-live="assertive">{errorMsg}</div>
                )}
                <label className="form-label">
                  Usuario
                  <input type="text" name="username" required placeholder="tu_usuario" className="form-input" disabled={loading} />
                </label>
                <label className="form-label">
                  Email
                  <input type="email" name="email" required placeholder="tu@email.com" className="form-input" disabled={loading} />
                </label>
                <label className="form-label">
                  Contraseña
                  <input type="password" name="password" required placeholder="********" className="form-input" disabled={loading} />
                </label>
                <label className="form-label">
                  Confirmar contraseña
                  <input type="password" name="confirm" required placeholder="********" className="form-input" disabled={loading} />
                </label>

                <div className="form-actions">
                  <button type="button" onClick={closeLogin} className="btn-secondary" disabled={loading}>Cancelar</button>
                  <button type="submit" className="btn-primary" disabled={loading}>{loading ? "Creando..." : "Crear cuenta"}</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
export default Navbar;
