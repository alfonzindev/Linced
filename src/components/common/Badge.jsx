/* =========================================================
   FILE: src/components/common/Badge.jsx
   PURPOSE: Insignia de color semántico (éxito, información, alerta,
   peligro, violeta, neutral) usada en estados de proyecto y tipos
   de notificación.
   ========================================================= */

import React from "react";

const TONE_VARS = {
  success: { bg: "var(--success-bg)", text: "var(--success-text)" },
  info: { bg: "var(--info-bg)", text: "var(--info-text)" },
  warning: { bg: "var(--warning-bg)", text: "var(--warning-text)" },
  danger: { bg: "var(--danger-bg)", text: "var(--danger-text)" },
  violet: { bg: "var(--violet-bg)", text: "var(--violet-text)" },
  rose: { bg: "var(--rose-bg)", text: "var(--rose-text)" },
  neutral: { bg: "var(--bg-hover)", text: "var(--text-secondary)" },
};

export default function Badge({ tone = "neutral", children }) {
  const colors = TONE_VARS[tone] || TONE_VARS.neutral;
  return (
    <span className="badge" style={{ background: colors.bg, color: colors.text }}>
      {children}
    </span>
  );
}
