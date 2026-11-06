/* =========================================================
   FILE: src/components/dashboard/StatsGrid.jsx
   PURPOSE: Calcula y muestra las estadísticas reales del usuario:
   total de proyectos, activos, favoritos, documentos y papelera.
   ========================================================= */

import React from "react";
import StatCard from "./StatCard";
import { FolderIcon, CheckIcon, StarIcon, FileTextIcon, TrashIcon } from "../icons/Icons";

export default function StatsGrid({ projects, trashCount, onNavigate }) {
  const total = projects.length;
  const active = projects.filter((p) => p.state && p.state !== "Terminado" && p.state !== "Archivado").length;
  const favorites = projects.filter((p) => p.favorite).length;
  const documents = projects.reduce((sum, p) => sum + (p.documents?.length || 0), 0);

  return (
    <div className="stats-grid">
      <StatCard icon={FolderIcon} value={total} label="Proyectos" tone="info" onClick={() => onNavigate("projects")} />
      <StatCard icon={CheckIcon} value={active} label="Activos" tone="success" onClick={() => onNavigate("projects")} />
      <StatCard icon={StarIcon} value={favorites} label="Favoritos" tone="violet" onClick={() => onNavigate("favorites")} />
      <StatCard icon={FileTextIcon} value={documents} label="Documentos" tone="info" onClick={() => onNavigate("documents")} />
      <StatCard icon={TrashIcon} value={trashCount} label="En la papelera" tone="danger" onClick={() => onNavigate("trash")} />
    </div>
  );
}
