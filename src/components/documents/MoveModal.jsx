/* =========================================================
   FILE: src/components/documents/MoveModal.jsx
   PURPOSE: Modal para mover un archivo o carpeta a otra carpeta.
   ========================================================= */

import React, { useState } from "react";
import { XIcon, FolderIcon, MoveIcon } from "../icons/Icons";

export default function MoveModal({
  isOpen,
  onClose,
  item,
  isFolder = false,
  allFolders = [],
  onConfirmMove,
}) {
  const [targetFolderId, setTargetFolderId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !item) return null;

  // Filtrar carpetas disponibles (no permitir mover una carpeta a sí misma)
  const availableFolders = allFolders.filter((f) => !isFolder || f.id !== item.id);

  const handleMove = async () => {
    setSubmitting(true);
    try {
      await onConfirmMove(item, targetFolderId || null);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop fade-in" onClick={onClose}>
      <div className="modal-card move-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <span className="modal-icon-badge">
              <MoveIcon size={18} />
            </span>
            <div>
              <h3>Mover {isFolder ? "carpeta" : "archivo"}</h3>
              <p className="text-muted">{item.name}</p>
            </div>
          </div>
          <button className="icon-btn modal-close-btn" onClick={onClose} aria-label="Cerrar">
            <XIcon size={18} />
          </button>
        </div>

        <div className="modal-body">
          <p className="text-muted" style={{ marginBottom: "1rem" }}>
            Selecciona la ubicación de destino para este elemento:
          </p>

          <div className="move-folder-list">
            <label className={`move-folder-option ${targetFolderId === "" ? "selected" : ""}`}>
              <input
                type="radio"
                name="targetFolder"
                value=""
                checked={targetFolderId === ""}
                onChange={() => setTargetFolderId("")}
              />
              <FolderIcon size={16} />
              <span>Mi Unidad (Carpeta raíz)</span>
            </label>

            {availableFolders.map((f) => (
              <label
                key={f.id}
                className={`move-folder-option ${targetFolderId === f.id ? "selected" : ""}`}
              >
                <input
                  type="radio"
                  name="targetFolder"
                  value={f.id}
                  checked={targetFolderId === f.id}
                  onChange={() => setTargetFolderId(f.id)}
                />
                <FolderIcon size={16} />
                <span>{f.name}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </button>
          <button className="btn btn-primary" onClick={handleMove} disabled={submitting}>
            {submitting ? "Moviendo..." : "Mover aquí"}
          </button>
        </div>
      </div>
    </div>
  );
}
