/* =========================================================
   FILE: src/components/common/AutosaveIndicator.jsx
   PURPOSE: Indicador discreto de guardado automático mostrado en
   la vista de detalle de proyecto y en el perfil.
   ========================================================= */

import React from "react";
import { CheckIcon, ClockIcon, AlertTriangleIcon } from "../icons/Icons";

const STATE_CONFIG = {
  idle: { icon: CheckIcon, label: "Guardado", color: "var(--success-text)" },
  saving: { icon: ClockIcon, label: "Guardando...", color: "var(--text-secondary)" },
  typing: { icon: ClockIcon, label: "Escribiendo...", color: "var(--text-tertiary)" },
  error: { icon: AlertTriangleIcon, label: "Error al guardar", color: "var(--danger-text)" },
};

export default function AutosaveIndicator({ status = "idle" }) {
  const config = STATE_CONFIG[status] || STATE_CONFIG.idle;
  const Icon = config.icon;

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.4rem",
        fontSize: "0.78rem",
        fontWeight: 500,
        color: config.color,
      }}
    >
      <Icon size={14} />
      {config.label}
    </span>
  );
}
