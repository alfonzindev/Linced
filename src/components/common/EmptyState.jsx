/* =========================================================
   FILE: src/components/common/EmptyState.jsx
   PURPOSE: Estado vacío reutilizable para secciones sin datos
   (proyectos, documentos, papelera, notificaciones).
   ========================================================= */

import React from "react";

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div
      className="surface-card fade-in"
      style={{
        padding: "3rem 1.5rem",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "0.85rem",
      }}
    >
      {Icon && (
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: "50%",
            background: "var(--bg-hover)",
            color: "var(--text-tertiary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon size={24} />
        </div>
      )}
      <h3 style={{ fontSize: "1rem" }}>{title}</h3>
      {description && (
        <p className="text-muted" style={{ fontSize: "0.85rem", maxWidth: 320 }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}
