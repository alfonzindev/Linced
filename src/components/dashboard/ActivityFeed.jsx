/* =========================================================
   FILE: src/components/dashboard/ActivityFeed.jsx
   PURPOSE: Lista de actividad reciente (creaciones, actualizaciones,
   favoritos, documentos, papelera) con hora relativa.
   ========================================================= */

import React from "react";
import { ACTIVITY_LABELS } from "../../services/activityService";
import { timeAgo } from "../../utils/dateUtils";
import { ClockIcon } from "../icons/Icons";

const DOT_TONE = {
  created: "#3b82f6",
  updated: "#0ea5e9",
  favorited: "#7c3aed",
  unfavorited: "#94a3b8",
  trashed: "#ef4444",
  restored: "#16a34a",
  document_added: "#16a34a",
};

export default function ActivityFeed({ items }) {
  return (
    <div className="surface-card activity-card">
      <div className="section-heading">
        <h2>Actividad reciente</h2>
      </div>

      {items.length === 0 ? (
        <p className="text-muted" style={{ fontSize: "0.85rem" }}>
          Todavía no hay actividad registrada en tu espacio.
        </p>
      ) : (
        <ul className="activity-list">
          {items.map((item) => (
            <li key={item.id} className="activity-item">
              <span className="activity-dot" style={{ background: DOT_TONE[item.type] || "#94a3b8" }} />
              <div className="activity-item-body">
                <p className="activity-item-title">{ACTIVITY_LABELS[item.type] || "Actividad"}</p>
                {item.projectName && <p className="activity-item-sub">{item.projectName}</p>}
              </div>
              <span className="activity-item-time">
                <ClockIcon size={12} /> {timeAgo(item.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
