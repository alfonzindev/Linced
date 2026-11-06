/* =========================================================
   FILE: src/components/dashboard/QuickAccessPanel.jsx
   PURPOSE: Panel de "Vista rápida" con accesos y cantidades reales
   a proyectos, favoritos, documentos y papelera.
   ========================================================= */

import React from "react";
import { FolderIcon, StarIcon, FileTextIcon, TrashIcon, ChevronRightIcon } from "../icons/Icons";

export default function QuickAccessPanel({ counts, onNavigate }) {
  const items = [
    { key: "projects", label: "Proyectos", icon: FolderIcon, value: counts.projectsCount },
    { key: "favorites", label: "Favoritos", icon: StarIcon, value: counts.favoritesCount },
    { key: "documents", label: "Documentos", icon: FileTextIcon, value: counts.documentsCount },
    { key: "trash", label: "Papelera", icon: TrashIcon, value: counts.trashCount },
  ];

  return (
    <div className="surface-card quick-access-card">
      <div className="section-heading">
        <h2>Vista rápida</h2>
      </div>
      <ul className="quick-access-list">
        {items.map((item) => (
          <li key={item.key}>
            <button onClick={() => onNavigate(item.key)}>
              <span className="quick-access-icon">
                <item.icon size={17} />
              </span>
              <span className="quick-access-label">{item.label}</span>
              <span className="quick-access-value">{item.value}</span>
              <ChevronRightIcon size={15} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
