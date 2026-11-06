/* =========================================================
   FILE: src/components/documents/DocumentShareModal.jsx
   PURPOSE: Modal para compartir un archivo o carpeta mediante
   enlace seguro: linced.web.app/share/XXXXXXXX
   Permite permisos (restringido, lector, editor), expiración
   y revocación inmediata.
   ========================================================= */

import React, { useEffect, useState } from "react";
import {
  createOrUpdateDocumentShare,
  getShareForItem,
  toggleShareStatus,
} from "../../services/documentShareService";
import {
  XIcon,
  ShareIcon,
  CopyIcon,
  CheckIcon,
} from "../icons/Icons";

export default function DocumentShareModal({
  isOpen,
  onClose,
  item,
  isFolder = false,
  userId,
  ownerName,
  showAlert,
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [active, setActive] = useState(true);
  const [permission, setPermission] = useState("reader"); // "reader" | "editor" | "restricted"
  const [expiresAt, setExpiresAt] = useState("");
  const [token, setToken] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen || !item) return;
    setLoading(true);
    getShareForItem(item.id)
      .then((share) => {
        if (share) {
          setToken(share.token);
          setActive(share.active);
          setPermission(share.permission || "reader");
          setExpiresAt(share.expiresAt ? share.expiresAt.split("T")[0] : "");
        } else {
          setToken("");
          setActive(true);
          setPermission("reader");
          setExpiresAt("");
        }
      })
      .catch(() => showAlert?.("Error", "No se pudo cargar la configuración de compartición.", "error"))
      .finally(() => setLoading(false));
  }, [isOpen, item, showAlert]);

  if (!isOpen || !item) return null;

  const shareUrl = token
    ? `${window.location.origin}${window.location.pathname}?docShare=${token}`
    : "";

  const handleGenerateOrSave = async () => {
    setSaving(true);
    try {
      const expIso = expiresAt ? new Date(expiresAt + "T23:59:59").toISOString() : null;
      const res = await createOrUpdateDocumentShare(userId, ownerName, {
        itemId: item.id,
        itemType: isFolder ? "folder" : "file",
        permission,
        expiresAt: expIso,
        active,
      });
      setToken(res.token);
      showAlert?.("Listo", "Enlace de compartición actualizado.", "success");
    } catch (err) {
      showAlert?.("Error", "No se pudo actualizar el enlace.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!token) return;
    setSaving(true);
    try {
      const nextActive = !active;
      await toggleShareStatus(token, nextActive);
      setActive(nextActive);
      showAlert?.(
        nextActive ? "Enlace activado" : "Enlace revocado",
        nextActive ? "Cualquiera con el enlace puede acceder nuevamente." : "El acceso mediante este enlace fue suspendido.",
        "info"
      );
    } catch (err) {
      showAlert?.("Error", "No se pudo cambiar el estado del enlace.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="modal-backdrop fade-in" onClick={onClose}>
      <div className="modal-card doc-share-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <span className="modal-icon-badge">
              <ShareIcon size={18} />
            </span>
            <div>
              <h3>Compartir {isFolder ? "carpeta" : "archivo"}</h3>
              <p className="text-muted">{item.name}</p>
            </div>
          </div>
          <button className="icon-btn modal-close-btn" onClick={onClose} aria-label="Cerrar">
            <XIcon size={18} />
          </button>
        </div>

        <div className="modal-body doc-share-body">
          {loading ? (
            <div className="share-loading">
              <span className="spinner" /> Cargando enlace...
            </div>
          ) : (
            <>
              {token ? (
                <div className="share-link-box">
                  <div className="share-link-header-row">
                    <label className="info-label" style={{ margin: 0 }}>Enlace de acceso seguro</label>
                    <span className={`share-status-pill ${active ? "active" : "revoked"}`}>
                      <span className="share-status-dot" />
                      {active ? "Activo" : "Revocado"}
                    </span>
                  </div>
                  <div className="share-input-row">
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      className="share-url-input"
                    />
                    <button className="btn btn-primary" type="button" onClick={handleCopy}>
                      {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
                      {copied ? "¡Copiado!" : "Copiar enlace"}
                    </button>
                  </div>
                  <p className="share-hint">
                    Cualquier persona con este enlace podrá acceder según el permiso otorgado sin necesidad de tener cuenta en LINced.
                  </p>
                </div>
              ) : (
                <div className="share-cta-banner">
                  <p>Aún no has generado un enlace para este elemento. Configura los permisos abajo y haz clic en "Generar enlace".</p>
                </div>
              )}

              <div className="share-settings-grid">
                <div className="share-setting-item">
                  <label className="info-label">Nivel de permiso</label>
                  <select
                    className="input-field"
                    value={permission}
                    onChange={(e) => setPermission(e.target.value)}
                  >
                    <option value="reader">Lector (Solo previsualizar y descargar)</option>
                    <option value="editor">
                      Editor ({isFolder ? "Subir archivos a la carpeta" : "Descargar y proponer cambios"})
                    </option>
                    <option value="restricted">Restringido (Solo usuarios autenticados)</option>
                  </select>
                </div>

                <div className="share-setting-item">
                  <label className="info-label">Expiración (opcional)</label>
                  <input
                    type="date"
                    className="input-field"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                  />
                </div>
              </div>

              {token && (
                <div className="share-toggle-row">
                  <div className="share-toggle-info">
                    <strong>Control del enlace</strong>
                    <p className="text-muted">
                      {active ? "Activo (accesible mediante la URL pública)" : "Revocado (el enlace devolverá acceso denegado)"}
                    </p>
                  </div>
                  <button
                    className={`btn ${active ? "btn-danger" : "btn-secondary"} btn-sm`}
                    onClick={handleToggleActive}
                    disabled={saving}
                  >
                    {active ? "Revocar enlace" : "Reactivar enlace"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cerrar
          </button>
          <button className="btn btn-primary" onClick={handleGenerateOrSave} disabled={saving}>
            {saving ? "Guardando..." : token ? "Actualizar enlace" : "Generar enlace"}
          </button>
        </div>
      </div>
    </div>
  );
}
