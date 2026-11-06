/* =========================================================
   FILE: src/components/settings/DeviceLinkingManager.jsx
   PURPOSE: Gestor de vinculación de dispositivos en LINced Web.
   Permite al usuario autenticado generar códigos temporales,
   monitorear la conexión en tiempo real y revocar accesos.
   ========================================================= */

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  createDeviceLinkSession,
  listenToLinkCode,
  cancelDeviceLinkSession,
  getLinkedDevices,
  revokeLinkedDevice,
} from "../../services/deviceLinkService";
import {
  CheckIcon,
  ClockIcon,
  RotateIcon,
  TrashIcon,
} from "../icons/Icons";
import ConfirmModal from "../common/ConfirmModal";
import "./DeviceLinkingManager.css";

export default function DeviceLinkingManager({ user }) {
  const [activeSession, setActiveSession] = useState(null);
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutos en segundos
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [devices, setDevices] = useState([]);
  const [devicesLoading, setDevicesLoading] = useState(true);
  const [revokingId, setRevokingId] = useState(null);

  // Estado del modal del sistema LINced (reemplaza alert() y window.confirm())
  const [modalConfig, setModalConfig] = useState({
    isOpen: false,
    title: "",
    message: "",
    type: "info",
    confirmLabel: "Entendido",
    cancelLabel: null,
    onConfirm: null,
  });

  const closeModal = () => {
    setModalConfig((prev) => ({ ...prev, isOpen: false }));
  };

  const timerRef = useRef(null);
  const unsubscribeRef = useRef(null);

  // Cargar dispositivos vinculados
  const loadDevices = useCallback(async () => {
    if (!user?.uid) return;
    setDevicesLoading(true);
    try {
      const list = await getLinkedDevices(user.uid);
      setDevices(list);
    } catch (e) {
      console.warn("Error cargando dispositivos:", e);
    } finally {
      setDevicesLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    loadDevices();
  }, [loadDevices]);

  // Manejo de la cuenta regresiva de 10 minutos
  useEffect(() => {
    if (activeSession) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setStatusText("expired");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeSession]);

  // Limpiar escuchas al desmontar
  useEffect(() => {
    return () => {
      if (unsubscribeRef.current) unsubscribeRef.current();
    };
  }, []);

  const handleGenerateCode = async () => {
    if (!user) return;
    setLoading(true);
    setStatusText("waiting");
    setTimeLeft(600);
    setCopied(false);

    if (unsubscribeRef.current) unsubscribeRef.current();

    try {
      const session = await createDeviceLinkSession(user);
      setActiveSession(session);

      // Escuchar consumo en tiempo real
      unsubscribeRef.current = listenToLinkCode(session.codeHash, (data) => {
        if (data.status === "consumed") {
          setStatusText("connected");
          clearInterval(timerRef.current);
          loadDevices();
          setTimeout(() => {
            setActiveSession(null);
            setStatusText("");
          }, 5000);
        } else if (data.status === "revoked") {
          setStatusText("revoked");
          clearInterval(timerRef.current);
        } else if (data.status === "expired") {
          setStatusText("expired");
          clearInterval(timerRef.current);
        }
      });
    } catch (err) {
      console.error("Error generando código de vinculación:", err);
      setModalConfig({
        isOpen: true,
        title: "No se pudo generar el código",
        message: "Ocurrió un error al preparar la sesión de vinculación. Verifica tu conexión e intenta nuevamente.",
        type: "error",
        confirmLabel: "Entendido",
        cancelLabel: null,
        onConfirm: null,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSession = async () => {
    if (activeSession?.codeHash) {
      await cancelDeviceLinkSession(activeSession.codeHash);
    }
    if (unsubscribeRef.current) unsubscribeRef.current();
    if (timerRef.current) clearInterval(timerRef.current);
    setActiveSession(null);
    setStatusText("");
  };

  const handleCopyCode = () => {
    if (!activeSession?.rawCode) return;
    navigator.clipboard.writeText(activeSession.rawCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleRevokeDevice = (deviceId) => {
    if (!user?.uid || !deviceId) return;

    setModalConfig({
      isOpen: true,
      title: "Desvincular computadora",
      message: "Esta computadora perderá el acceso a LINced Desktop de inmediato y su sesión será cerrada remotamente.",
      type: "warning",
      confirmLabel: "Desvincular",
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        closeModal();
        setRevokingId(deviceId);
        try {
          await revokeLinkedDevice(user.uid, deviceId);
          await loadDevices();
        } catch (err) {
          console.error("Error revocando dispositivo:", err);
          setModalConfig({
            isOpen: true,
            title: "Error al desvincular",
            message: "No se pudo revocar el acceso a esta computadora. Intenta nuevamente.",
            type: "error",
            confirmLabel: "Entendido",
            cancelLabel: null,
            onConfirm: null,
          });
        } finally {
          setRevokingId(null);
        }
      },
    });
  };

  // Formato mm:ss
  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div className="device-linking-manager surface-card settings-card">
      <div className="settings-row" style={{ alignItems: "flex-start" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span className="device-manager-badge-icon">🖥️</span>
            <h3>LINced Desktop</h3>
          </div>
          <p className="text-muted" style={{ margin: "0.25rem 0 0" }}>
            Conecta tu computadora con tu cuenta de LINced mediante un código seguro de un solo uso.
          </p>
        </div>

        {!activeSession && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleGenerateCode}
            disabled={loading}
          >
            {loading ? "Generando..." : "Vincular LINced Desktop"}
          </button>
        )}
      </div>

      {/* Panel interactivo de Código Activo */}
      {activeSession && (
        <div className="active-code-panel fade-in">
          {statusText === "connected" ? (
            <div className="code-connected-state fade-in">
              <div className="code-connected-icon">
                <CheckIcon size={24} />
              </div>
              <h4>¡LINced Desktop conectado con éxito!</h4>
              <p>Tu computadora ha sido vinculada y la sesión se inició automáticamente.</p>
            </div>
          ) : statusText === "expired" ? (
            <div className="code-expired-state fade-in">
              <ClockIcon size={20} className="text-warning" />
              <span>El código ha expirado (más de 10 minutos).</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleGenerateCode}
              >
                Generar nuevo código
              </button>
            </div>
          ) : (
            <div className="code-display-box">
              <div className="code-info-top">
                <span className="code-helper-text">
                  Abre <strong>LINced Desktop</strong> en tu computadora e ingresa este código:
                </span>
                <span className="code-countdown-badge" title="Tiempo restante antes de expirar">
                  <ClockIcon size={13} />
                  <span>{formatTimer(timeLeft)}</span>
                </span>
              </div>

              {/* Código destacado */}
              <div className="code-large-banner">
                <span className="code-string">{activeSession.rawCode}</span>
                <button
                  type="button"
                  className={`btn ${copied ? "btn-success" : "btn-secondary"} btn-sm code-copy-btn`}
                  onClick={handleCopyCode}
                  title="Copiar código al portapapeles"
                >
                  {copied ? (
                    <>
                      <CheckIcon size={14} /> <span>¡Copiado!</span>
                    </>
                  ) : (
                    <span>Copiar código</span>
                  )}
                </button>
              </div>

              {/* Estado de espera en vivo */}
              <div className="code-footer-row">
                <div className="code-live-indicator">
                  <span className="pulse-dot" />
                  <span>Esperando conexión desde tu aplicación de escritorio...</span>
                </div>

                <div className="code-actions-group">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleGenerateCode}
                    title="Regenerar un nuevo código"
                  >
                    <RotateIcon size={13} /> Regenerar
                  </button>
                  <button
                    type="button"
                    className="btn btn-text btn-sm text-muted"
                    onClick={handleCancelSession}
                    title="Cancelar vinculación"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Lista de computadoras vinculadas */}
      <div className="linked-devices-list-section">
        <h4 className="linked-devices-title">Computadoras vinculadas</h4>

        {devicesLoading ? (
          <div className="devices-loading-state">
            <span className="spinner" style={{ width: 18, height: 18 }} />
            <span className="text-muted" style={{ fontSize: "0.85rem" }}>
              Cargando dispositivos...
            </span>
          </div>
        ) : devices.length === 0 ? (
          <p className="no-devices-text">
            No tienes computadoras vinculadas actualmente. Haz clic en "Vincular LINced Desktop" para conectar esta PC.
          </p>
        ) : (
          <div className="devices-grid">
            {devices.map((dev) => {
              const isRevoked = dev.status === "revoked";
              return (
                <div
                  key={dev.id}
                  className={`device-card ${isRevoked ? "is-revoked" : ""}`}
                >
                  <div className="device-card-header">
                    <span className="device-icon">🖥️</span>
                    <div className="device-card-texts">
                      <strong className="device-name">{dev.deviceName || "LINced Desktop"}</strong>
                      <span className="device-os">
                        {dev.os || "Windows"} · {isRevoked ? "Acceso revocado" : "Activo"}
                      </span>
                    </div>
                    <span className={`device-status-pill ${isRevoked ? "status-revoked" : "status-active"}`}>
                      {isRevoked ? "Revocado" : "Vinculado"}
                    </span>
                  </div>

                  <div className="device-card-meta">
                    <span className="device-date">
                      Vinculado: {new Date(dev.linkedAt).toLocaleDateString()}
                    </span>

                    {!isRevoked && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm device-revoke-btn"
                        onClick={() => handleRevokeDevice(dev.id)}
                        disabled={revokingId === dev.id}
                        title="Revocar acceso de esta computadora"
                      >
                        <TrashIcon size={13} />
                        <span>{revokingId === dev.id ? "Revocando..." : "Revocar acceso"}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal oficial del sistema LINced (reemplaza alert y confirm nativos) */}
      <ConfirmModal
        isOpen={modalConfig.isOpen}
        title={modalConfig.title}
        message={modalConfig.message}
        type={modalConfig.type}
        confirmLabel={modalConfig.confirmLabel}
        cancelLabel={modalConfig.cancelLabel}
        onClose={closeModal}
        onConfirm={modalConfig.onConfirm}
      />
    </div>
  );
}
