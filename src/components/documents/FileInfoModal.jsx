/* =========================================================
   FILE: src/components/documents/FileInfoModal.jsx
   PURPOSE: Modal detallado con toda la información y metadatos
   del archivo o carpeta seleccionada.
   ========================================================= */

import React from "react";
import { formatBytes } from "../../utils/constants";
import { timeAgo } from "../../utils/dateUtils";
import {
  XIcon,
  FileTextIcon,
  FolderIcon,
  CopyIcon,
  LockIcon,
  ShareIcon,
} from "../icons/Icons";

export default function FileInfoModal({ isOpen, onClose, item, isFolder = false, folderPathName = "Mi Unidad", ownerName = "Tú" }) {
  if (!isOpen || !item) return null;

  const copyId = () => {
    navigator.clipboard.writeText(item.id);
  };

  const copyShareLink = () => {
    if (item.shared?.token) {
      const link = `${window.location.origin}${window.location.pathname}?docShare=${item.shared.token}`;
      navigator.clipboard.writeText(link);
    }
  };

  return (
    <div className="modal-backdrop fade-in" onClick={onClose}>
      <div className="modal-card file-info-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <span className="modal-icon-badge">
              {isFolder ? <FolderIcon size={18} /> : <FileTextIcon size={18} />}
            </span>
            <div>
              <h3>Información de {isFolder ? "la carpeta" : "archivo"}</h3>
              <p className="text-muted">{item.name}</p>
            </div>
          </div>
          <button className="icon-btn modal-close-btn" onClick={onClose} aria-label="Cerrar">
            <XIcon size={18} />
          </button>
        </div>

        <div className="modal-body file-info-body">
          <div className="info-field-group">
            <label className="info-label">Nombre</label>
            <div className="info-value"><strong>{item.name}</strong></div>
          </div>

          {!isFolder && (
            <>
              <div className="info-grid-row">
                <div className="info-field-group">
                  <label className="info-label">Tipo de archivo</label>
                  <div className="info-value">{item.mimeType || item.extension?.toUpperCase() || "Archivo"}</div>
                </div>
                <div className="info-field-group">
                  <label className="info-label">Extensión</label>
                  <div className="info-value">.{item.extension || "bin"}</div>
                </div>
              </div>

              <div className="info-field-group">
                <label className="info-label">Tamaño</label>
                <div className="info-value">
                  <strong>{formatBytes(item.size)}</strong>
                  <span className="text-muted" style={{ marginLeft: "0.5rem" }}>({Number(item.size || 0).toLocaleString()} bytes)</span>
                </div>
              </div>
            </>
          )}

          <div className="info-grid-row">
            <div className="info-field-group">
              <label className="info-label">Propietario</label>
              <div className="info-value">{ownerName}</div>
            </div>
            <div className="info-field-group">
              <label className="info-label">Ubicación</label>
              <div className="info-value">{folderPathName}</div>
            </div>
          </div>

          <div className="info-grid-row">
            <div className="info-field-group">
              <label className="info-label">Fecha de creación / subida</label>
              <div className="info-value">
                {item.createdAt ? `${timeAgo(item.createdAt)} (${new Date(item.createdAt).toLocaleDateString()})` : "—"}
              </div>
            </div>
            <div className="info-field-group">
              <label className="info-label">Última modificación</label>
              <div className="info-value">
                {item.updatedAt ? timeAgo(item.updatedAt) : "—"}
              </div>
            </div>
          </div>

          <div className="info-field-group">
            <label className="info-label">Estado</label>
            <div className="info-value">
              <span className={`badge ${item.isDeleted ? "badge-danger" : "badge-success"}`}>
                {item.isDeleted ? "En la Papelera" : "Activo"}
              </span>
            </div>
          </div>

          <div className="info-field-group">
            <label className="info-label">Compartición</label>
            <div className="info-value">
              {item.shared?.isShared ? (
                <div className="shared-info-block">
                  <span className="badge badge-info">
                    <ShareIcon size={12} /> Compartido como {item.shared.permission === "editor" ? "Editor" : "Lector"}
                  </span>
                  {item.shared.expiresAt && (
                    <small className="text-muted">Expira: {new Date(item.shared.expiresAt).toLocaleDateString()}</small>
                  )}
                  <button className="btn btn-secondary btn-sm" onClick={copyShareLink}>
                    <CopyIcon size={14} /> Copiar enlace compartido
                  </button>
                </div>
              ) : (
                <span className="text-muted"><LockIcon size={14} /> Privado (Solo tú puedes acceder)</span>
              )}
            </div>
          </div>

          <div className="info-field-group">
            <label className="info-label">ID Único</label>
            <div className="info-id-row">
              <code>{item.id}</code>
              <button className="icon-btn" title="Copiar ID" onClick={copyId}>
                <CopyIcon size={14} />
              </button>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
