/* =========================================================
   FILE: src/components/auth/DeviceLinkScreen.jsx
   PURPOSE: Pantalla de inicio de sesión de LINced Desktop
   mediante vinculación por código de dispositivo (Device Linking).
   Sustituye a Google Login dentro de WebView2 y proporciona una
   experiencia nativa, moderna y 100% segura.
   ========================================================= */

import React, { useState } from "react";
import {
  formatDisplayCode,
  verifyAndAuthenticateDevice,
} from "../../services/deviceLinkService";
import {
  CheckIcon,
  AlertTriangleIcon,
  LockIcon,
  ExternalLinkIcon,
  MailIcon,
} from "../icons/Icons";
import { LOGO_URL } from "../../utils/constants";
import "./DeviceLinkScreen.css";

export default function DeviceLinkScreen({ onSwitchToEmail }) {
  const [inputVal, setInputVal] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [success, setSuccess] = useState(false);

  const handleInputChange = (e) => {
    const formatted = formatDisplayCode(e.target.value);
    setInputVal(formatted);
    if (errorMsg) setErrorMsg("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inputVal.trim()) return;

    setErrorMsg("");
    setSubmitting(true);

    try {
      await verifyAndAuthenticateDevice(inputVal);
      setSuccess(true);
      // Firebase Auth actualizará el estado global onAuthStateChanged en App.js
    } catch (err) {
      setErrorMsg(err.message || "No se pudo verificar el código. Intenta nuevamente.");
      setSubmitting(false);
    }
  };

  return (
    <div className="device-link-page fade-in">
      <div className="device-link-card">
        {/* Encabezado con Logo Oficial */}
        <div className="device-link-header">
          <img src={LOGO_URL} alt="LINced" className="device-link-logo" />
          <h1 className="device-link-title">Conecta tu computadora</h1>
          <p className="device-link-subtitle">
            Vincula esta aplicación con tu cuenta activa de LINced de forma rápida y segura.
          </p>
        </div>

        {/* Mensaje de Éxito */}
        {success ? (
          <div className="device-link-success-state fade-in">
            <div className="device-link-success-icon">
              <CheckIcon size={28} />
            </div>
            <h3>¡Dispositivo conectado!</h3>
            <p>Iniciando sesión en tu espacio de trabajo...</p>
          </div>
        ) : (
          <>
            {/* Instrucciones de Paso a Paso */}
            <div className="device-link-instructions">
              <div className="instruction-step">
                <span className="step-num">1</span>
                <span>Abre <strong>LINced Web</strong> en tu navegador.</span>
              </div>
              <div className="instruction-step">
                <span className="step-num">2</span>
                <span>Ve a <strong>Configuración → Dispositivos</strong>.</span>
              </div>
              <div className="instruction-step">
                <span className="step-num">3</span>
                <span>Pulsa <strong>Generar código</strong> e ingrésalo abajo:</span>
              </div>
            </div>

            {/* Alerta de Error */}
            {errorMsg && (
              <div className="device-link-alert fade-in">
                <AlertTriangleIcon size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Formulario de Ingreso de Código */}
            <form onSubmit={handleSubmit} className="device-link-form">
              <div className="device-link-field">
                <label className="device-link-label">Código de vinculación</label>
                <div className="device-link-input-wrap">
                  <LockIcon size={16} className="device-link-input-icon" />
                  <input
                    type="text"
                    className="device-link-input"
                    value={inputVal}
                    onChange={handleInputChange}
                    placeholder="LIN-XXXX-XXXX"
                    maxLength={13}
                    autoFocus
                    spellCheck={false}
                    autoCapitalize="characters"
                    disabled={submitting}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary device-link-submit-btn"
                disabled={submitting || inputVal.length < 8}
              >
                {submitting ? (
                  <>
                    <span className="spinner" style={{ width: 16, height: 16 }} />
                    <span>Verificando código...</span>
                  </>
                ) : (
                  <span>Conectar LINced Desktop</span>
                )}
              </button>
            </form>

            {/* Enlace alternativo: Iniciar sesión con correo y contraseña */}
            <div className="device-link-footer">
              <div className="device-link-divider">
                <span>o</span>
              </div>

              {onSwitchToEmail && (
                <button
                  type="button"
                  className="btn btn-secondary device-link-switch-btn"
                  onClick={onSwitchToEmail}
                >
                  <MailIcon size={16} />
                  <span>Iniciar con correo y contraseña</span>
                </button>
              )}

              <p className="device-link-web-hint">
                ¿No tienes cuenta? Regístrate gratis desde{" "}
                <a
                  href="https://linced.web.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="device-link-link"
                >
                  linced.web.app <ExternalLinkIcon size={12} />
                </a>
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
