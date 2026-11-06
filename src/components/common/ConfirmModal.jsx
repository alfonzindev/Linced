/* =========================================================
   FILE: src/components/common/ConfirmModal.jsx
   PURPOSE: Modal reutilizable para avisos y confirmaciones
   (reemplaza al antiguo NotificationModal con un diseño premium).
   ========================================================= */

import React, { useEffect } from "react";
import { XIcon, CheckIcon, AlertTriangleIcon, InfoIcon } from "../icons/Icons";

const TYPE_CONFIG = {
  info: { icon: InfoIcon, color: "var(--info-text)", bg: "var(--info-bg)" },
  success: { icon: CheckIcon, color: "var(--success-text)", bg: "var(--success-bg)" },
  error: { icon: AlertTriangleIcon, color: "var(--danger-text)", bg: "var(--danger-bg)" },
  warning: { icon: AlertTriangleIcon, color: "var(--warning-text)", bg: "var(--warning-bg)" },
};

export default function ConfirmModal({
  isOpen,
  title,
  message,
  type = "info",
  onClose,
  onConfirm,
  confirmLabel = "Entendido",
  cancelLabel,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const config = TYPE_CONFIG[type] || TYPE_CONFIG.info;
  const Icon = config.icon;
  const isConfirmDialog = typeof onConfirm === "function";

  return (
    <div className="modal-overlay fade-in" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Cerrar">
          <XIcon size={16} />
        </button>

        <div className="modal-icon" style={{ background: config.bg, color: config.color }}>
          <Icon size={22} />
        </div>

        <h3 className="modal-title">{title || "Aviso del sistema"}</h3>
        {message && <p className="modal-message">{message}</p>}

        <div className="modal-actions">
          {isConfirmDialog && cancelLabel && (
            <button className="btn btn-secondary" onClick={onClose}>
              {cancelLabel}
            </button>
          )}
          <button
            className={isConfirmDialog ? "btn btn-danger" : "btn btn-primary"}
            onClick={() => {
              if (isConfirmDialog) onConfirm();
              else onClose();
            }}
          >
            {isConfirmDialog ? confirmLabel || "Confirmar" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
