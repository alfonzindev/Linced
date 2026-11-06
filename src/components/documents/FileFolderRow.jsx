/* =========================================================
   FILE: src/components/documents/FileFolderRow.jsx
   PURPOSE: Fila para vista en Lista de archivos y carpetas,
   con columnas de tamaño, fecha, tipo y menú de acciones.
   ========================================================= */

import React, { useEffect, useRef, useState } from "react";
import { formatBytes } from "../../utils/constants";
import { timeAgo } from "../../utils/dateUtils";
import {
  FolderIcon,
  FileTextIcon,
  ImageIcon,
  FileSpreadsheetIcon,
  MoreVerticalIcon,
  DownloadIcon,
  EyeIcon,
  PencilIcon,
  MoveIcon,
  ShareIcon,
  InfoIcon,
  TrashIcon,
} from "../icons/Icons";

export default function FileFolderRow({
  item,
  isFolder = false,
  onOpen,
  onDownload,
  onRename,
  onMove,
  onShare,
  onInfo,
  onTrash,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  const ext = (item.extension || "").toLowerCase();
  const isImg = ["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(ext);
  const isSheet = ["xls", "xlsx", "csv"].includes(ext);

  return (
    <div
      className={`drive-row ${isFolder ? "drive-row-folder" : "drive-row-file"}`}
      onDoubleClick={() => onOpen(item)}
    >
      <div className="drive-row-col-name" onClick={() => onOpen(item)}>
        <span className="drive-row-icon">
          {isFolder ? (
            <FolderIcon size={18} />
          ) : isImg ? (
            <ImageIcon size={18} />
          ) : isSheet ? (
            <FileSpreadsheetIcon size={18} />
          ) : (
            <FileTextIcon size={18} />
          )}
        </span>
        <strong className="drive-row-name" title={item.name}>
          {item.name}
        </strong>
      </div>

      <div className="drive-row-col-type text-muted">
        {isFolder ? "Carpeta" : item.extension ? item.extension.toUpperCase() : "Archivo"}
      </div>

      <div className="drive-row-col-size text-muted">
        {isFolder ? "—" : formatBytes(item.size)}
      </div>

      <div className="drive-row-col-date text-muted">
        {timeAgo(item.updatedAt || item.createdAt)}
      </div>

      <div className="drive-row-col-actions" ref={menuRef}>
        <button
          className="icon-btn drive-menu-trigger"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((prev) => !prev);
          }}
          aria-label="Acciones"
        >
          <MoreVerticalIcon size={16} />
        </button>

        {menuOpen && (
          <div className="dropdown-menu drive-dropdown fade-in">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onOpen(item);
              }}
            >
              <EyeIcon size={14} /> Abrir
            </button>

            {!isFolder && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(false);
                  onDownload(item);
                }}
              >
                <DownloadIcon size={14} /> Descargar
              </button>
            )}

            <button
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onShare(item);
              }}
            >
              <ShareIcon size={14} /> Compartir
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onRename(item);
              }}
            >
              <PencilIcon size={14} /> Renombrar
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onMove(item);
              }}
            >
              <MoveIcon size={14} /> Mover
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onInfo(item);
              }}
            >
              <InfoIcon size={14} /> Información
            </button>

            <div className="dropdown-divider" />

            <button
              className="dropdown-danger"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onTrash(item);
              }}
            >
              <TrashIcon size={14} /> Enviar a papelera
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
