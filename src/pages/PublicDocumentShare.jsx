/* =========================================================
   FILE: src/pages/PublicDocumentShare.jsx
   PURPOSE: Página pública para ver/descargar archivos y carpetas
   compartidos mediante token: linced.web.app/share/XXXXXXXX
   Permite acceso a personas SIN CUENTA de LINced.
   ========================================================= */

import React, { useEffect, useState } from "react";
import { getSharedResourceByToken } from "../services/documentShareService";
import { uploadFile } from "../services/fileService";
import { formatBytes, LOGO_URL } from "../utils/constants";
import { timeAgo } from "../utils/dateUtils";
import {
  FileTextIcon,
  FolderIcon,
  DownloadIcon,
  LockIcon,
  UploadIcon,
  EyeIcon,
} from "../components/icons/Icons";
import FilePreviewModal from "../components/documents/FilePreviewModal";

export default function PublicDocumentShare({ shareToken, currentUser }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [previewFile, setPreviewFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!shareToken) {
      setErrorMsg("No se proporcionó ningún token de enlace.");
      setLoading(false);
      return;
    }

    getSharedResourceByToken(shareToken).then((res) => {
      if (!res.valid) {
        setErrorMsg(res.error || "Este enlace no está disponible.");
      } else {
        setData(res);
      }
      setLoading(false);
    });
  }, [shareToken]);

  const handleUploadToFolder = async (e) => {
    const file = e.target.files[0];
    if (!file || !data?.item?.id) return;
    setUploading(true);
    try {
      await uploadFile(data.share.ownerId, file, data.item.id);
      // Recargar contenido
      const refreshed = await getSharedResourceByToken(shareToken);
      if (refreshed.valid) setData(refreshed);
    } catch (err) {
      alert("Error al subir archivo: " + err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const goHome = () => {
    window.location.href = `${window.location.origin}${window.location.pathname}`;
  };

  if (loading) {
    return (
      <div className="full-page-loader">
        <img src={LOGO_URL} alt="LINced" className="loader-logo" />
        <span className="spinner" /> Cargando recurso compartido...
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="public-portfolio-page public-portfolio-unavailable">
        <div className="public-portfolio-unavailable-card">
          <div
            className="modal-icon"
            style={{
              background: "var(--danger-bg)",
              color: "var(--danger-text)",
              margin: "0 auto 1rem",
            }}
          >
            <LockIcon size={24} />
          </div>
          <h1>Enlace no disponible</h1>
          <p className="text-muted">
            {errorMsg || "El propietario ha revocado este enlace o ha expirado."}
          </p>
          <button className="btn btn-primary" onClick={goHome}>
            Ir a la página principal de LINced
          </button>
        </div>
      </div>
    );
  }

  const { share, item, contents } = data;
  const isFolder = share.itemType === "folder";
  const canEdit = share.permission === "editor";

  return (
    <div className="public-portfolio-page" style={{ padding: "1.5rem" }}>
      <header className="public-portfolio-header">
        <div className="public-portfolio-brand">
          <img src={LOGO_URL} alt="LINced" className="public-portfolio-logo" />
          <span>LINced Documentos</span>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={goHome}>
          Conoce LINced
        </button>
      </header>

      <div className="surface-card" style={{ maxWidth: "800px", margin: "1.5rem auto", padding: "1.75rem", borderRadius: "var(--radius-xl)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
            <span className="storage-icon-wrap" style={{ background: isFolder ? "var(--warning-bg)" : "var(--info-bg)", color: isFolder ? "var(--warning-text)" : "var(--info-text)" }}>
              {isFolder ? <FolderIcon size={24} /> : <FileTextIcon size={24} />}
            </span>
            <div>
              <h2 style={{ fontSize: "1.25rem", margin: 0 }}>{item.name}</h2>
              <p className="text-muted" style={{ margin: "0.2rem 0 0", fontSize: "0.82rem" }}>
                Compartido por <strong>{share.ownerName}</strong> · Rol: <span className="badge badge-info">{canEdit ? "Editor" : "Lector"}</span>
              </p>
            </div>
          </div>

          {!isFolder && item.downloadURL && (
            <a
              href={item.downloadURL}
              download={item.name}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              <DownloadIcon size={16} /> Descargar archivo ({formatBytes(item.size)})
            </a>
          )}
        </div>

        {/* Si es un archivo individual */}
        {!isFolder && (
          <div style={{ marginTop: "1.5rem", textAlign: "center" }}>
            <p className="text-muted" style={{ fontSize: "0.88rem" }}>
              Tamaño: <strong>{formatBytes(item.size)}</strong> · Modificado: {timeAgo(item.updatedAt || item.createdAt)}
            </p>
            <div style={{ marginTop: "1rem", display: "flex", gap: "0.75rem", justifyContent: "center" }}>
              <button className="btn btn-secondary" onClick={() => setPreviewFile(item)}>
                <EyeIcon size={16} /> Ver vista previa
              </button>
              <a
                href={item.downloadURL}
                download={item.name}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                <DownloadIcon size={16} /> Descargar
              </a>
            </div>
          </div>
        )}

        {/* Si es una carpeta */}
        {isFolder && (
          <div style={{ marginTop: "1.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h4>Contenido de la carpeta ({contents.files.length} archivos, {contents.subfolders.length} subcarpetas)</h4>

              {canEdit && (
                <label className="btn btn-secondary btn-sm" style={{ cursor: "pointer" }}>
                  <UploadIcon size={14} /> {uploading ? "Subiendo..." : "Subir archivo a esta carpeta"}
                  <input
                    type="file"
                    disabled={uploading}
                    onChange={handleUploadToFolder}
                    style={{ display: "none" }}
                  />
                </label>
              )}
            </div>

            {contents.files.length === 0 && contents.subfolders.length === 0 ? (
              <p className="text-muted" style={{ textAlign: "center", padding: "2rem 0" }}>
                Esta carpeta compartida está vacía.
              </p>
            ) : (
              <div className="surface-card documents-list">
                {contents.subfolders.map((sf) => (
                  <div key={sf.id} className="document-row">
                    <span className="document-row-icon">
                      <FolderIcon size={17} />
                    </span>
                    <div className="document-row-info">
                      <strong>{sf.name}</strong>
                      <span className="text-muted">Subcarpeta</span>
                    </div>
                  </div>
                ))}

                {contents.files.map((cf) => (
                  <div key={cf.id} className="document-row">
                    <span className="document-row-icon">
                      <FileTextIcon size={17} />
                    </span>
                    <div className="document-row-info">
                      <strong>{cf.name}</strong>
                      <span className="text-muted">{formatBytes(cf.size)} · {timeAgo(cf.createdAt)}</span>
                    </div>
                    <div className="document-row-actions">
                      <button className="icon-btn" title="Previsualizar" onClick={() => setPreviewFile(cf)}>
                        <EyeIcon size={15} />
                      </button>
                      <a href={cf.downloadURL} download={cf.name} target="_blank" rel="noopener noreferrer" className="icon-btn" title="Descargar">
                        <DownloadIcon size={15} />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <FilePreviewModal
        isOpen={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        file={previewFile}
      />
    </div>
  );
}
