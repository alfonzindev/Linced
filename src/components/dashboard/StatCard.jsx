/* =========================================================
   FILE: src/components/dashboard/StatCard.jsx
   PURPOSE: Tarjeta individual de estadística (proyectos, activos,
   favoritos, documentos, papelera) calculada desde datos reales.
   ========================================================= */

import React from "react";

const TONE_STYLES = {
  info: { bg: "var(--info-bg)", color: "var(--info-text)" },
  success: { bg: "var(--success-bg)", color: "var(--success-text)" },
  violet: { bg: "var(--violet-bg)", color: "var(--violet-text)" },
  warning: { bg: "var(--warning-bg)", color: "var(--warning-text)" },
  danger: { bg: "var(--danger-bg)", color: "var(--danger-text)" },
};

export default function StatCard({ icon: Icon, value, label, tone = "info", onClick }) {
  const colors = TONE_STYLES[tone] || TONE_STYLES.info;

  return (
    <button className="stat-card" onClick={onClick}>
      <div className="stat-card-icon" style={{ background: colors.bg, color: colors.color }}>
        <Icon size={20} />
      </div>
      <div>
        <div className="stat-card-value">{value}</div>
        <div className="stat-card-label">{label}</div>
      </div>
    </button>
  );
}
