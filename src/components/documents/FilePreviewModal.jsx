/* =========================================================
   FILE: src/components/documents/FilePreviewModal.jsx
   PURPOSE: Previsualizador universal de archivos para LINced
   (PDF, imágenes, audio, video y fallback con descarga).
   ========================================================= */

import React from "react";
import { formatBytes } from "../../utils/constants";
import {
  XIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  ImageIcon,
} from "../icons/Icons";

export default function FilePreviewModal({ isOpen, onClose, file }) {
  if (!isOpen || !file) return null;

  const ext = (file.extension || "").toLowerCase();
  const mime = (file.mimeType || "").toLowerCase();

  const isImage = mime.startsWith("image/") || ["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(ext);
  const isPdf = mime === "application/pdf" || ext === "pdf";
  const isVideo = mime.startsWith("video/") || ["mp4", "webm", "ogg"].includes(ext);
  const isAudio = mime.startsWith("audio/") || ["mp3", "wav", "ogg", "m4a"].includes(ext);

  return (
    <div className="modal-backdrop preview-backdrop fade-in" onClick={onClose}>
      <div className="preview-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="preview-modal-header">
          <div className="preview-header-info">
            <span className="preview-icon">
              {isImage ? <ImageIcon size={18} /> : <FileTextIcon size={18} />}
            </span>
            <div className="preview-text-block">
              <strong className="preview-filename">{file.name}</strong>
              <small className="text-muted">{formatBytes(file.size)}</small>
            </div>
          </div>

          <div className="preview-header-actions">
            <a
              href={file.downloadURL}
              download={file.name}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
              title="Descargar archivo"
            >
              <DownloadIcon size={14} /> Descargar
            </a>
            <a
              href={file.downloadURL}
              target="_blank"
              rel="noopener noreferrer"
              className="icon-btn"
              title="Abrir en pestaña nueva"
            >
              <ExternalLinkIcon size={16} />
            </a>
            <button className="icon-btn preview-close-btn" onClick={onClose} aria-label="Cerrar">
              <XIcon size={18} />
            </button>
          </div>
        </div>

        <div className="preview-modal-content">
          {isImage && (
            <div className="preview-image-wrap">
              <img src={file.downloadURL} alt={file.name} className="preview-image" />
            </div>
          )}

          {isPdf && (
            <iframe
              src={file.downloadURL}
              title={file.name}
              className="preview-iframe"
            />
          )}

          {isVideo && (
            <div className="preview-media-wrap">
              <video src={file.downloadURL} controls className="preview-video" autoPlay />
            </div>
          )}

          {isAudio && (
            <div className="preview-audio-wrap">
              <audio src={file.downloadURL} controls className="preview-audio" autoPlay />
            </div>
          )}

          {!isImage && !isPdf && !isVideo && !isAudio && (
            <div className="preview-fallback">
              <div className="preview-fallback-icon">
                <FileTextIcon size={48} />
              </div>
              <h3>Vista previa no disponible para este formato</h3>
              <p className="text-muted">
                Este tipo de archivo ({file.extension ? `.${file.extension}` : "desconocido"}) no puede previsualizarse directamente en el navegador.
              </p>
              <a
                href={file.downloadURL}
                download={file.name}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                <DownloadIcon size={16} /> Descargar archivo
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
