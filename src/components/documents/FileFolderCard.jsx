/* =========================================================
   FILE: src/components/documents/FileFolderCard.jsx
   PURPOSE: Tarjeta para vista en Cuadrícula de archivos y carpetas,
   con menú contextual de acciones e indicadores de estado.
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

export default function FileFolderCard({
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
      className={`drive-card ${isFolder ? "drive-card-folder" : "drive-card-file"}`}
      onDoubleClick={() => onOpen(item)}
    >
      <div className="drive-card-top">
        <div className="drive-card-icon-wrap" onClick={() => onOpen(item)}>
          {isFolder ? (
            <FolderIcon size={32} />
          ) : isImg ? (
            <ImageIcon size={30} />
          ) : isSheet ? (
            <FileSpreadsheetIcon size={30} />
          ) : (
            <FileTextIcon size={30} />
          )}
        </div>

        <div className="drive-card-menu-wrap" ref={menuRef}>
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

      <div className="drive-card-info" onClick={() => onOpen(item)}>
        <strong className="drive-card-name" title={item.name}>
          {item.name}
        </strong>
        <div className="drive-card-meta">
          <span>{isFolder ? "Carpeta" : formatBytes(item.size)}</span>
          <span>·</span>
          <span>{timeAgo(item.updatedAt || item.createdAt)}</span>
        </div>
      </div>
    </div>
  );
}
