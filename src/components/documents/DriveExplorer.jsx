/* =========================================================
   FILE: src/components/documents/DriveExplorer.jsx
   PURPOSE: Explorador de archivos tipo Google Drive con identidad
   LINced: navegación por breadcrumb, vistas lista y cuadrícula,
   botón "+ Nuevo", ordenamiento dinámico, subida múltiple y carpetas.
   ========================================================= */

import React, { useMemo, useRef, useState } from "react";
import Breadcrumbs from "./Breadcrumbs";
import FileFolderCard from "./FileFolderCard";
import FileFolderRow from "./FileFolderRow";
import FileInfoModal from "./FileInfoModal";
import FilePreviewModal from "./FilePreviewModal";
import DocumentShareModal from "./DocumentShareModal";
import MoveModal from "./MoveModal";
import EmptyState from "../common/EmptyState";
import {
  FolderIcon,
  PlusIcon,
  SearchIcon,
  ListIcon,
  GridIcon,
  FolderPlusIcon,
  UploadIcon,
  FolderUpIcon,
  ChevronDownIcon,
} from "../icons/Icons";

export default function DriveExplorer({
  currentFolder,
  folderPath,
  folders,
  files,
  allFolders,
  profile,
  userId,
  ownerName,
  onNavigateToRoot,
  onNavigateToFolder,
  onCreateFolder,
  onUploadFiles,
  onUploadFolderFiles,
  onRenameItem,
  onMoveItem,
  onTrashItem,
  showAlert,
  uploading,
  uploadProgressText,
}) {
  const [viewMode, setViewMode] = useState("grid"); // "grid" | "list"
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("name"); // "name" | "date" | "size" | "type"
  const [sortOrder, setSortOrder] = useState("asc"); // "asc" | "desc"
  const [newMenuOpen, setNewMenuOpen] = useState(false);

  // Modales
  const [infoModalItem, setInfoModalItem] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [shareItem, setShareItem] = useState(null);
  const [moveItem, setMoveItem] = useState(null);
  const [renamePrompt, setRenamePrompt] = useState(null); // { item, isFolder, newName }
  const [newFolderPrompt, setNewFolderPrompt] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  const fileInputRef = useRef(null);
  const multipleFilesInputRef = useRef(null);
  const folderInputRef = useRef(null);

  // Filtrado y ordenamiento
  const filteredFolders = useMemo(() => {
    let list = folders.filter((f) => f.name.toLowerCase().includes(search.toLowerCase()));
    return list.sort((a, b) => {
      if (sortBy === "date") {
        const da = new Date(a.updatedAt || a.createdAt);
        const db = new Date(b.updatedAt || b.createdAt);
        return sortOrder === "asc" ? da - db : db - da;
      }
      return sortOrder === "asc" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
    });
  }, [folders, search, sortBy, sortOrder]);

  const filteredFiles = useMemo(() => {
    let list = files.filter(
      (f) =>
        f.name.toLowerCase().includes(search.toLowerCase()) ||
        (f.extension && f.extension.toLowerCase().includes(search.toLowerCase()))
    );

    return list.sort((a, b) => {
      if (sortBy === "size") {
        return sortOrder === "asc" ? (a.size || 0) - (b.size || 0) : (b.size || 0) - (a.size || 0);
      }
      if (sortBy === "date") {
        const da = new Date(a.updatedAt || a.createdAt);
        const db = new Date(b.updatedAt || b.createdAt);
        return sortOrder === "asc" ? da - db : db - da;
      }
      if (sortBy === "type") {
        const ta = a.extension || "";
        const tb = b.extension || "";
        return sortOrder === "asc" ? ta.localeCompare(tb) : tb.localeCompare(ta);
      }
      return sortOrder === "asc" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
    });
  }, [files, search, sortBy, sortOrder]);

  // Handlers para acciones
  const handleOpenItem = (item, isFolder) => {
    if (isFolder) {
      onNavigateToFolder(item);
    } else {
      setPreviewFile(item);
    }
  };

  const handleDownloadFile = (file) => {
    const link = document.createElement("a");
    link.href = file.downloadURL;
    link.download = file.name;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCreateFolderSubmit = (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    onCreateFolder(newFolderName.trim(), currentFolder?.id || null);
    setNewFolderName("");
    setNewFolderPrompt(false);
  };

  const handleRenameSubmit = (e) => {
    e.preventDefault();
    if (!renamePrompt?.newName.trim()) return;
    onRenameItem(renamePrompt.item, renamePrompt.isFolder, renamePrompt.newName.trim());
    setRenamePrompt(null);
  };

  const handleSingleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      onUploadFiles([file], currentFolder?.id || null);
    }
    e.target.value = "";
  };

  const handleMultipleFilesUpload = (e) => {
    const fileList = Array.from(e.target.files);
    if (fileList.length > 0) {
      onUploadFiles(fileList, currentFolder?.id || null);
    }
    e.target.value = "";
  };

  const handleFolderUpload = (e) => {
    const fileList = Array.from(e.target.files);
    if (fileList.length > 0) {
      onUploadFolderFiles(fileList, currentFolder?.id || null);
    }
    e.target.value = "";
  };

  const currentPathString = folderPath.length > 0 ? folderPath.map((f) => f.name).join(" / ") : "Mi Unidad";

  return (
    <div className="drive-explorer">
      {/* Barra de herramientas superior */}
      <div className="drive-toolbar">
        <div className="drive-toolbar-left">
          {/* Botón + Nuevo con menú desplegable */}
          <div className="drive-new-dropdown-wrap">
            <button
              className="btn btn-primary drive-btn-new"
              onClick={() => setNewMenuOpen((prev) => !prev)}
            >
              <PlusIcon size={16} /> Nuevo <ChevronDownIcon size={14} />
            </button>

            {newMenuOpen && (
              <div
                className="dropdown-menu drive-new-menu fade-in"
                onClick={() => setNewMenuOpen(false)}
              >
                <button
                  type="button"
                  className="dropdown-item drive-new-item"
                  onClick={() => setNewFolderPrompt(true)}
                >
                  <span className="dropdown-item-icon folder-icon">
                    <FolderPlusIcon size={16} />
                  </span>
                  <span>Nueva carpeta</span>
                </button>
                <div className="dropdown-divider" />
                <button
                  type="button"
                  className="dropdown-item drive-new-item"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <span className="dropdown-item-icon upload-icon">
                    <UploadIcon size={16} />
                  </span>
                  <span>Subir archivo</span>
                </button>
                <button
                  type="button"
                  className="dropdown-item drive-new-item"
                  onClick={() => multipleFilesInputRef.current?.click()}
                >
                  <span className="dropdown-item-icon multi-upload-icon">
                    <UploadIcon size={16} />
                  </span>
                  <span>Subir varios archivos</span>
                </button>
                <button
                  type="button"
                  className="dropdown-item drive-new-item"
                  onClick={() => folderInputRef.current?.click()}
                >
                  <span className="dropdown-item-icon folder-upload-icon">
                    <FolderUpIcon size={16} />
                  </span>
                  <span>Subir carpeta</span>
                </button>
              </div>
            )}
          </div>

          <Breadcrumbs
            path={folderPath}
            onNavigateToRoot={onNavigateToRoot}
            onNavigateToFolder={onNavigateToFolder}
          />
        </div>

        <div className="drive-toolbar-right">
          {/* Buscador */}
          <div className="topbar-search drive-search-box">
            <SearchIcon size={15} />
            <input
              type="text"
              placeholder="Buscar en Documentos..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Selector de orden */}
          <div className="drive-sort-select-wrap">
            <select
              className="drive-sort-select"
              value={`${sortBy}_${sortOrder}`}
              onChange={(e) => {
                const [by, order] = e.target.value.split("_");
                setSortBy(by);
                setSortOrder(order);
              }}
            >
              <option value="name_asc">Nombre (A - Z)</option>
              <option value="name_desc">Nombre (Z - A)</option>
              <option value="date_desc">Más recientes primero</option>
              <option value="date_asc">Más antiguos primero</option>
              <option value="size_desc">Mayor tamaño primero</option>
              <option value="size_asc">Menor tamaño primero</option>
              <option value="type_asc">Tipo de archivo</option>
            </select>
          </div>

          {/* Conmutador de vista cuadrícula / lista */}
          <div className="drive-view-toggle">
            <button
              className={`icon-btn ${viewMode === "grid" ? "drive-view-active" : ""}`}
              onClick={() => setViewMode("grid")}
              title="Vista en cuadrícula"
              aria-label="Vista en cuadrícula"
            >
              <GridIcon size={16} />
            </button>
            <button
              className={`icon-btn ${viewMode === "list" ? "drive-view-active" : ""}`}
              onClick={() => setViewMode("list")}
              title="Vista en lista"
              aria-label="Vista en lista"
            >
              <ListIcon size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Indicador de subida activa */}
      {uploading && (
        <div className="drive-uploading-banner fade-in">
          <span className="spinner" />
          <span>{uploadProgressText || "Subiendo archivos a tu espacio LINced..."}</span>
        </div>
      )}

      {/* Inputs ocultos de subida */}
      <input
        ref={fileInputRef}
        type="file"
        style={{ display: "none" }}
        onChange={handleSingleFileUpload}
      />
      <input
        ref={multipleFilesInputRef}
        type="file"
        multiple
        style={{ display: "none" }}
        onChange={handleMultipleFilesUpload}
      />
      <input
        ref={folderInputRef}
        type="file"
        webkitdirectory=""
        directory=""
        style={{ display: "none" }}
        onChange={handleFolderUpload}
      />

      {/* Contenido principal */}
      {filteredFolders.length === 0 && filteredFiles.length === 0 ? (
        <EmptyState
          icon={FolderIcon}
          title={search ? "Sin resultados para tu búsqueda" : "Esta carpeta está vacía"}
          description={
            search
              ? "Prueba buscando con otro término."
              : 'Haz clic en "+ Nuevo" para crear carpetas o subir tus archivos aquí.'
          }
        />
      ) : (
        <div className="drive-content-scroll">
          {/* Sección de Carpetas */}
          {filteredFolders.length > 0 && (
            <div className="drive-section">
              <h3 className="drive-section-title">
                Carpetas ({filteredFolders.length})
              </h3>

              {viewMode === "grid" ? (
                <div className="drive-grid">
                  {filteredFolders.map((f) => (
                    <FileFolderCard
                      key={f.id}
                      item={f}
                      isFolder
                      onOpen={() => handleOpenItem(f, true)}
                      onRename={() => setRenamePrompt({ item: f, isFolder: true, newName: f.name })}
                      onMove={() => setMoveItem({ item: f, isFolder: true })}
                      onShare={() => setShareItem({ item: f, isFolder: true })}
                      onInfo={() => setInfoModalItem({ item: f, isFolder: true })}
                      onTrash={() => onTrashItem(f, true)}
                    />
                  ))}
                </div>
              ) : (
                <div className="surface-card drive-list-table">
                  <div className="drive-list-header">
                    <span>Nombre</span>
                    <span>Tipo</span>
                    <span>Tamaño</span>
                    <span>Modificado</span>
                    <span>Acciones</span>
                  </div>
                  {filteredFolders.map((f) => (
                    <FileFolderRow
                      key={f.id}
                      item={f}
                      isFolder
                      onOpen={() => handleOpenItem(f, true)}
                      onRename={() => setRenamePrompt({ item: f, isFolder: true, newName: f.name })}
                      onMove={() => setMoveItem({ item: f, isFolder: true })}
                      onShare={() => setShareItem({ item: f, isFolder: true })}
                      onInfo={() => setInfoModalItem({ item: f, isFolder: true })}
                      onTrash={() => onTrashItem(f, true)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Sección de Archivos */}
          {filteredFiles.length > 0 && (
            <div className="drive-section">
              <h3 className="drive-section-title">
                Archivos ({filteredFiles.length})
              </h3>

              {viewMode === "grid" ? (
                <div className="drive-grid">
                  {filteredFiles.map((f) => (
                    <FileFolderCard
                      key={f.id}
                      item={f}
                      isFolder={false}
                      onOpen={() => handleOpenItem(f, false)}
                      onDownload={() => handleDownloadFile(f)}
                      onRename={() => setRenamePrompt({ item: f, isFolder: false, newName: f.name })}
                      onMove={() => setMoveItem({ item: f, isFolder: false })}
                      onShare={() => setShareItem({ item: f, isFolder: false })}
                      onInfo={() => setInfoModalItem({ item: f, isFolder: false })}
                      onTrash={() => onTrashItem(f, false)}
                    />
                  ))}
                </div>
              ) : (
                <div className="surface-card drive-list-table">
                  <div className="drive-list-header">
                    <span>Nombre</span>
                    <span>Tipo</span>
                    <span>Tamaño</span>
                    <span>Modificado</span>
                    <span>Acciones</span>
                  </div>
                  {filteredFiles.map((f) => (
                    <FileFolderRow
                      key={f.id}
                      item={f}
                      isFolder={false}
                      onOpen={() => handleOpenItem(f, false)}
                      onDownload={() => handleDownloadFile(f)}
                      onRename={() => setRenamePrompt({ item: f, isFolder: false, newName: f.name })}
                      onMove={() => setMoveItem({ item: f, isFolder: false })}
                      onShare={() => setShareItem({ item: f, isFolder: false })}
                      onInfo={() => setInfoModalItem({ item: f, isFolder: false })}
                      onTrash={() => onTrashItem(f, false)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal: Crear Carpeta */}
      {newFolderPrompt && (
        <div className="modal-backdrop fade-in" onClick={() => setNewFolderPrompt(false)}>
          <div className="modal-card modal-prompt-card" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleCreateFolderSubmit}>
              <h3>Nueva carpeta</h3>
              <input
                type="text"
                className="input-field"
                placeholder="Nombre de la carpeta..."
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                autoFocus
              />
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setNewFolderPrompt(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={!newFolderName.trim()}>
                  Crear
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Renombrar Item */}
      {renamePrompt && (
        <div className="modal-backdrop fade-in" onClick={() => setRenamePrompt(null)}>
          <div className="modal-card modal-prompt-card" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleRenameSubmit}>
              <h3>Renombrar {renamePrompt.isFolder ? "carpeta" : "archivo"}</h3>
              <input
                type="text"
                className="input-field"
                value={renamePrompt.newName}
                onChange={(e) =>
                  setRenamePrompt((prev) => ({ ...prev, newName: e.target.value }))
                }
                autoFocus
              />
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setRenamePrompt(null)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!renamePrompt.newName.trim()}
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modales auxiliares */}
      <FileInfoModal
        isOpen={Boolean(infoModalItem)}
        onClose={() => setInfoModalItem(null)}
        item={infoModalItem?.item}
        isFolder={infoModalItem?.isFolder}
        folderPathName={currentPathString}
        ownerName={ownerName}
      />

      <FilePreviewModal
        isOpen={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        file={previewFile}
      />

      <DocumentShareModal
        isOpen={Boolean(shareItem)}
        onClose={() => setShareItem(null)}
        item={shareItem?.item}
        isFolder={shareItem?.isFolder}
        userId={userId}
        ownerName={ownerName}
        showAlert={showAlert}
      />

      <MoveModal
        isOpen={Boolean(moveItem)}
        onClose={() => setMoveItem(null)}
        item={moveItem?.item}
        isFolder={moveItem?.isFolder}
        allFolders={allFolders}
        onConfirmMove={onMoveItem}
      />
    </div>
  );
}
