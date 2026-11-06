/* =========================================================
   FILE: src/pages/Notifications.jsx
   PURPOSE: Página completa de notificaciones, accesible desde el
   menú lateral. Permite marcar todo como leído, eliminar una
   notificación puntual o eliminarlas todas.
   ========================================================= */

import React, { useState } from "react";
import NotificationsPanel from "../components/dashboard/NotificationsPanel";
import ConfirmModal from "../components/common/ConfirmModal";
import { CheckIcon, TrashIcon } from "../components/icons/Icons";

export default function Notifications({ items, onMarkRead, onMarkAllRead, onDelete, onDeleteAll, unreadCount }) {
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  const handleConfirmDeleteAll = () => {
    onDeleteAll();
    setConfirmDeleteAll(false);
  };

  return (
    <div className="notifications-page fade-in">
      <div className="page-header">
        <div>
          <h1>Notificaciones</h1>
          <p className="text-muted">
            {unreadCount > 0 ? `${unreadCount} sin leer` : "Estás al día"}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
          {unreadCount > 0 && (
            <button className="btn btn-secondary" onClick={onMarkAllRead}>
              <CheckIcon size={15} /> Marcar todo como leído
            </button>
          )}
          {items.length > 0 && (
            <button className="btn btn-danger" onClick={() => setConfirmDeleteAll(true)}>
              <TrashIcon size={15} /> Borrar todas
            </button>
          )}
        </div>
      </div>

      <NotificationsPanel items={items} onMarkRead={onMarkRead} onDelete={onDelete} showHeader={false} />

      <ConfirmModal
        isOpen={confirmDeleteAll}
        title="Borrar todas las notificaciones"
        message="Esta acción eliminará permanentemente todas tus notificaciones."
        type="error"
        onClose={() => setConfirmDeleteAll(false)}
        onConfirm={handleConfirmDeleteAll}
        confirmLabel="Borrar todas"
        cancelLabel="Cancelar"
      />
    </div>
  );
}
