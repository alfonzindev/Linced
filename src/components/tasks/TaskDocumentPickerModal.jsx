/* =========================================================
   FILE: src/components/tasks/TaskDocumentPickerModal.jsx
   PURPOSE: Selector para vincular documentos existentes desde la
   biblioteca de Documentos a una tarea, sin duplicar archivos.
   ========================================================= */

import React, { useEffect, useState } from "react";
import { getAllUserFiles } from "../../services/fileService";
import { formatBytes } from "../../utils/constants";
import {
  XIcon,
  PaperclipIcon,
  FileTextIcon,
  SearchIcon,
} from "../icons/Icons";

export default function TaskDocumentPickerModal({
  isOpen,
  onClose,
  userId,
  currentlyLinkedIds = [],
  onConfirmLink,
}) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedFileIds, setSelectedFileIds] = useState([]);

  useEffect(() => {
    if (!isOpen || !userId) return;
    setLoading(true);
    getAllUserFiles(userId)
      .then((data) => {
        setFiles(data);
        setSelectedFileIds([]);
      })
      .catch((err) => console.error("Error al cargar archivos para vincular:", err))
      .finally(() => setLoading(false));
  }, [isOpen, userId]);

  if (!isOpen) return null;

  const toggleSelect = (id) => {
    setSelectedFileIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const filtered = files.filter(
    (f) =>
      !currentlyLinkedIds.includes(f.id) &&
      (f.name.toLowerCase().includes(search.toLowerCase()) ||
        (f.extension && f.extension.toLowerCase().includes(search.toLowerCase())))
  );

  const handleConfirm = () => {
    const selectedFiles = files.filter((f) => selectedFileIds.includes(f.id));
    onConfirmLink(selectedFiles);
    onClose();
  };

  return (
    <div className="modal-backdrop fade-in" onClick={onClose}>
      <div className="modal-card doc-picker-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <span className="modal-icon-badge">
              <PaperclipIcon size={18} />
            </span>
            <div>
              <h3>Vincular archivos de Documentos</h3>
              <p className="text-muted">
                Selecciona archivos existentes sin ocupar almacenamiento duplicado.
              </p>
            </div>
          </div>
          <button className="icon-btn modal-close-btn" onClick={onClose} aria-label="Cerrar">
            <XIcon size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="topbar-search" style={{ marginBottom: "1rem" }}>
            <SearchIcon size={16} />
            <input
              type="text"
              placeholder="Buscar archivo por nombre o extensión..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="share-loading">
              <span className="spinner" /> Cargando archivos disponibles...
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-muted" style={{ textAlign: "center", padding: "1.5rem 0" }}>
              {search ? "No se encontraron archivos." : "No hay archivos disponibles en tu biblioteca para vincular."}
            </p>
          ) : (
            <div className="doc-picker-list">
              {filtered.map((file) => {
                const isSelected = selectedFileIds.includes(file.id);
                return (
                  <div
                    key={file.id}
                    className={`doc-picker-item ${isSelected ? "selected" : ""}`}
                    onClick={() => toggleSelect(file.id)}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(file.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <FileTextIcon size={18} className="text-accent" />
                    <div className="doc-picker-info">
                      <strong title={file.name}>{file.name}</strong>
                      <small className="text-muted">{formatBytes(file.size)}</small>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="btn btn-primary"
            onClick={handleConfirm}
            disabled={selectedFileIds.length === 0}
          >
            Vincular {selectedFileIds.length > 0 ? `(${selectedFileIds.length})` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}
