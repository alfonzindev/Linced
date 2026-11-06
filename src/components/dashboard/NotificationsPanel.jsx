/* =========================================================
   FILE: src/components/dashboard/NotificationsPanel.jsx
   PURPOSE: Panel de notificaciones reutilizable (tarjeta del inicio,
   desplegable de la barra superior y página completa). Permite
   marcar cada notificación como leída y eliminarla individualmente.
   ========================================================= */

import React from "react";
import { BellIcon, CheckIcon, TrashIcon } from "../icons/Icons";
import { timeAgo } from "../../utils/dateUtils";

const DOT_TONE = {
  info: "#3b82f6",
  success: "#16a34a",
  warning: "#d97706",
  error: "#dc2626",
};

export default function NotificationsPanel({
  items,
  onMarkRead,
  onDelete,
  compact = false,
  showHeader = true,
  onViewAll,
}) {
  return (
    <div className={compact ? "notifications-panel notifications-panel-compact" : "surface-card notifications-panel"}>
      {showHeader && (
        <div className="section-heading">
          <h2>Notificaciones</h2>
          {onViewAll && (
            <button className="link-accent" onClick={onViewAll}>
              Ver todas
            </button>
          )}
        </div>
      )}

      {items.length === 0 ? (
        <div className="notifications-empty">
          <BellIcon size={20} />
          <p>No tienes notificaciones por ahora.</p>
        </div>
      ) : (
        <ul className="notifications-list">
          {items.map((n) => (
            <li key={n.id} className={`notification-item ${n.read ? "" : "notification-item-unread"}`}>
              <span className="notification-dot" style={{ background: n.read ? "transparent" : DOT_TONE[n.type] || "#94a3b8" }} />
              <div className="notification-body">
                <p className="notification-title">{n.title}</p>
                <p className="notification-message">{n.message}</p>
                <span className="notification-time">{timeAgo(n.createdAt)}</span>
              </div>
              <div className="notification-actions">
                {!n.read && (
                  <button className="notification-read-btn" onClick={() => onMarkRead(n)} aria-label="Marcar como leída" title="Marcar como leída">
                    <CheckIcon size={13} />
                  </button>
                )}
                {onDelete && (
                  <button className="notification-delete-btn" onClick={() => onDelete(n)} aria-label="Eliminar notificación" title="Eliminar notificación">
                    <TrashIcon size={13} />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
