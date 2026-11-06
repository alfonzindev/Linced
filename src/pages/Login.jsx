/* =========================================================
   FILE: src/pages/Login.jsx
   PURPOSE: Pantalla de inicio de sesión y registro de LINced.
   - En Desktop (Tauri): Muestra por defecto la pantalla de
     vinculación de dispositivo (Device Linking) con opción a
     correo/contraseña. Google está desactivado en WebView2.
   - En Web: Mantiene el inicio de sesión completo con Google
     y correo/contraseña intacto.
   ========================================================= */

import React, { useState } from "react";
import {
  loginWithGoogle,
  loginWithEmail,
  registerWithEmail,
  resetPassword,
} from "../services/authService";
import { isTauriDesktop } from "../services/desktopBrowserService";
import DeviceLinkScreen from "../components/auth/DeviceLinkScreen";
import { MailIcon, AlertTriangleIcon, CheckIcon, LockIcon } from "../components/icons/Icons";
import { LOGO_URL } from "../utils/constants";

export default function Login() {
  const isDesktop = isTauriDesktop();
  // En Desktop inicia en modo 'device-link'; en Web inicia en 'credentials'
  const [desktopAuthMode, setDesktopAuthMode] = useState(isDesktop ? "device-link" : "credentials");

  const [isRegistering, setIsRegistering] = useState(() => {
    const shouldRegister = sessionStorage.getItem("linced-open-register") === "1";
    if (shouldRegister) sessionStorage.removeItem("linced-open-register");
    return shouldRegister;
  });

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Si estamos en Desktop y el usuario está en modo Device Linking, renderizar pantalla dedicada
  if (isDesktop && desktopAuthMode === "device-link") {
    return <DeviceLinkScreen onSwitchToEmail={() => setDesktopAuthMode("credentials")} />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      if (isRegistering) {
        await registerWithEmail(email, password);
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err) {
      setError(traducirError(err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(traducirError(err.message));
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setError("Escribe tu correo primero para recuperar la contraseña.");
      return;
    }
    try {
      await resetPassword(email);
      setMessage("Correo de recuperación enviado. Revisa tu bandeja de entrada.");
    } catch (err) {
      setError(traducirError(err.message));
    }
  };

  return (
    <div className="login-page">
      <div className="login-showcase">
        <div className="login-showcase-brand">
          <img src={LOGO_URL} alt="LINced" className="login-showcase-logo" />
          <span>LINced</span>
        </div>
        <h2>Organiza tus ideas. Construye tu progreso.</h2>
        <p>
          Un espacio profesional para reunir tus proyectos, documentos y sistemas
          en un solo lugar, con acceso directo a lo que realmente importa.
        </p>
        <ul className="login-showcase-list">
          <li>Autoguardado en la nube en tiempo real</li>
          <li>Papelera con recuperación de 24 horas</li>
          <li>Un enlace principal de acceso directo por proyecto</li>
        </ul>
      </div>

      <div className="login-form-side">
        <div className="login-card fade-in">
          <div className="login-header">
            <h1 className="login-title">
              {isRegistering ? "Crea tu cuenta" : "Bienvenido de nuevo"}
            </h1>
            <p className="login-subtitle">
              {isRegistering
                ? "Empieza a organizar tu espacio profesional."
                : "Inicia sesión para continuar en LINced."}
            </p>
          </div>

          {error && (
            <div className="login-alert login-alert-error fade-in">
              <AlertTriangleIcon size={16} />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="login-alert login-alert-success fade-in">
              <CheckIcon size={16} />
              <span>{message}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label className="field-label">Correo electrónico</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                required
                className="field-input"
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="field-label">Contraseña</label>
              <div className="password-container">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className="field-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="password-toggle-btn"
                >
                  {showPassword ? "Ocultar" : "Ver"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary login-submit-btn"
              disabled={submitting}
            >
              {submitting
                ? "Procesando..."
                : isRegistering
                ? "Crear cuenta"
                : "Iniciar sesión"}
            </button>
          </form>

          {/* En WEB: Google Login habilitado normalmente */}
          {!isDesktop && (
            <>
              <div className="login-divider">
                <span>o</span>
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                className="btn btn-secondary google-login-btn"
              >
                <MailIcon size={16} /> Continuar con Google
              </button>
            </>
          )}

          {/* En DESKTOP: Botón para regresar al flujo de Device Linking */}
          {isDesktop && (
            <div style={{ marginTop: "1rem" }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: "100%", fontSize: "0.82rem" }}
                onClick={() => setDesktopAuthMode("device-link")}
              >
                <LockIcon size={15} />
                <span>Volver a vincular con código de dispositivo</span>
              </button>
            </div>
          )}

          <div className="login-footer-links">
            <button
              type="button"
              onClick={() => {
                setIsRegistering((v) => !v);
                setError("");
                setMessage("");
              }}
              className="login-link-btn"
            >
              {isRegistering
                ? "¿Ya tienes cuenta? Inicia sesión"
                : "¿No tienes cuenta? Regístrate"}
            </button>

            {!isRegistering && (
              <button
                type="button"
                onClick={handleForgotPassword}
                className="login-secondary-btn"
              >
                ¿Olvidaste tu contraseña?
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Traduce los mensajes técnicos de Firebase a español simple
function traducirError(message = "") {
  if (message.includes("auth/invalid-credential") || message.includes("auth/wrong-password")) {
    return "Correo o contraseña incorrectos.";
  }
  if (message.includes("auth/user-not-found")) return "No existe una cuenta con ese correo.";
  if (message.includes("auth/email-already-in-use")) return "Ese correo ya está registrado.";
  if (message.includes("auth/weak-password")) return "La contraseña debe tener al menos 6 caracteres.";
  if (message.includes("auth/invalid-email")) return "El correo electrónico no es válido.";
  if (message.includes("auth/popup-closed-by-user")) return "Se cerró la ventana de Google antes de continuar.";
  if (message.includes("auth/unauthorized-domain")) return "Dominio no autorizado para esta operación.";
  if (message.includes("auth/popup-blocked")) return "La ventana emergente fue bloqueada.";
  return "Ocurrió un error. Intenta nuevamente.";
}
