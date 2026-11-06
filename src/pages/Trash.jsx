/* =========================================================
   FILE: src/pages/Trash.jsx
   PURPOSE: Papelera de reciclaje unificada — proyectos, carpetas
   y archivos eliminados. Permite restaurar o eliminar definitivamente.
   Informa claramente sobre el uso de almacenamiento en papelera.
   ========================================================= */

import React, { useState } from "react";
import EmptyState from "../components/common/EmptyState";
import {
  TrashIcon,
  RotateIcon,
  AlertTriangleIcon,
  FolderIcon,
  FileTextIcon,
  HardDriveIcon,
} from "../components/icons/Icons";
import { trashTimeLeft } from "../utils/dateUtils";
import { formatBytes } from "../utils/constants";

export default function Trash({
  items = [], // proyectos en papelera
  fileTrashItems = [], // carpetas y archivos en papelera
  onRestoreProject,
  onDeleteProjectPermanently,
  onRestoreFileOrFolder,
  onDeleteFileOrFolderPermanently,
}) {
  const [activeTab, setActiveTab] = useState("all"); // "all" | "projects" | "files"

  const totalProjects = items.length;
  const totalFilesAndFolders = fileTrashItems.length;
  const totalItems = totalProjects + totalFilesAndFolders;

  const showProjects = activeTab === "all" || activeTab === "projects";
  const showFiles = activeTab === "all" || activeTab === "files";

  return (
    <div className="trash-page fade-in">
      <div className="page-header">
        <div>
          <h1>Papelera</h1>
          <p className="text-muted">
            {totalItems} {totalItems === 1 ? "elemento" : "elementos"} en la papelera.
          </p>
        </div>
      </div>

      {/* Alerta de almacenamiento */}
      <div className="surface-card storage-warning-msg" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-color)", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <HardDriveIcon size={18} />
        <span>
          <strong>Nota sobre almacenamiento:</strong> Los archivos en la papelera continúan ocupando espacio en tu cuota hasta que los elimines definitivamente.
        </span>
      </div>

      {/* Selector de pestañas */}
      <div className="filter-row scroll-hidden" style={{ margin: "0.5rem 0" }}>
        <button
          className={`filter-chip ${activeTab === "all" ? "filter-chip-active" : ""}`}
          onClick={() => setActiveTab("all")}
        >
          Todos ({totalItems})
        </button>
        <button
          className={`filter-chip ${activeTab === "projects" ? "filter-chip-active" : ""}`}
          onClick={() => setActiveTab("projects")}
        >
          Proyectos ({totalProjects})
        </button>
        <button
          className={`filter-chip ${activeTab === "files" ? "filter-chip-active" : ""}`}
          onClick={() => setActiveTab("files")}
        >
          Archivos y Carpetas ({totalFilesAndFolders})
        </button>
      </div>

      {totalItems === 0 ? (
        <EmptyState
          icon={TrashIcon}
          title="La papelera está vacía"
          description="Los proyectos, carpetas y archivos que elimines aparecerán aquí con opción a recuperarlos."
        />
      ) : (
        <div className="surface-card documents-list">
          {/* Proyectos en papelera */}
          {showProjects &&
            items.map((item) => (
              <div key={`proj-${item.id}`} className="document-row">
                <span className="document-row-icon trash-row-icon">
                  <FolderIcon size={17} />
                </span>
                <div className="document-row-info">
                  <strong>{item.name}</strong>
                  <span className="text-muted">
                    Proyecto · {trashTimeLeft(item.deletedAt) || "En papelera"}
                  </span>
                </div>
                <div className="document-row-actions">
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => onRestoreProject(item)}
                    title="Restaurar proyecto"
                  >
                    <RotateIcon size={14} /> Restaurar
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => onDeleteProjectPermanently(item)}
                    title="Eliminar proyecto definitivamente"
                  >
                    <AlertTriangleIcon size={14} /> Eliminar
                  </button>
                </div>
              </div>
            ))}

          {/* Archivos y carpetas de Documentos en papelera */}
          {showFiles &&
            fileTrashItems.map((item) => (
              <div key={`doc-${item.id}`} className="document-row">
                <span className="document-row-icon trash-row-icon">
                  {item.isFolder ? <FolderIcon size={17} /> : <FileTextIcon size={17} />}
                </span>
                <div className="document-row-info">
                  <strong>{item.name}</strong>
                  <span className="text-muted">
                    {item.isFolder ? "Carpeta" : `Archivo (${formatBytes(item.size)})`} · {trashTimeLeft(item.deletedAt) || "En papelera"}
                  </span>
                </div>
                <div className="document-row-actions">
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => onRestoreFileOrFolder(item)}
                    title="Restaurar"
                  >
                    <RotateIcon size={14} /> Restaurar
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => onDeleteFileOrFolderPermanently(item)}
                    title="Eliminar definitivamente y liberar espacio"
                  >
                    <AlertTriangleIcon size={14} /> Eliminar
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
