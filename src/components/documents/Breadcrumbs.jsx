/* =========================================================
   FILE: src/components/documents/Breadcrumbs.jsx
   PURPOSE: Barra de navegación jerárquica para carpetas y subcarpetas.
   ========================================================= */

import React from "react";
import { FolderIcon, ChevronRightIcon } from "../icons/Icons";

export default function Breadcrumbs({ path = [], onNavigateToRoot, onNavigateToFolder }) {
  return (
    <nav className="breadcrumbs-nav" aria-label="Navegación de carpetas">
      <button
        type="button"
        className={`breadcrumb-item ${path.length === 0 ? "breadcrumb-current" : ""}`}
        onClick={onNavigateToRoot}
      >
        <FolderIcon size={16} />
        <span>Mi Unidad</span>
      </button>

      {path.map((folder, index) => {
        const isLast = index === path.length - 1;
        return (
          <React.Fragment key={folder.id}>
            <span className="breadcrumb-separator">
              <ChevronRightIcon size={14} />
            </span>
            <button
              type="button"
              className={`breadcrumb-item ${isLast ? "breadcrumb-current" : ""}`}
              onClick={() => onNavigateToFolder(folder)}
              disabled={isLast}
            >
              <span>{folder.name}</span>
            </button>
          </React.Fragment>
        );
      })}
    </nav>
  );
}
