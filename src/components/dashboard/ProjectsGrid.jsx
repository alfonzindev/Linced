/* =========================================================
   FILE: src/components/dashboard/ProjectsGrid.jsx
   PURPOSE: Grilla responsiva de tarjetas de proyecto, con estado
   vacío cuando no hay resultados para la vista o búsqueda actual.
   ========================================================= */

import React from "react";
import ProjectCard from "./ProjectCard";
import EmptyState from "../common/EmptyState";
import { FolderIcon } from "../icons/Icons";

export default function ProjectsGrid({
  projects,
  onOpen,
  onToggleFavorite,
  onTrash,
  onOpenSystem,
  emptyTitle = "No se encontraron proyectos",
  emptyDescription = "Crea tu primer proyecto para empezar a organizar tu espacio.",
  emptyAction,
}) {
  if (projects.length === 0) {
    return <EmptyState icon={FolderIcon} title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  return (
    <div className="projects-grid">
      {projects.map((project) => (
        <ProjectCard
          key={project.id}
          project={project}
          onOpen={onOpen}
          onToggleFavorite={onToggleFavorite}
          onTrash={onTrash}
          onOpenSystem={onOpenSystem}
        />
      ))}
    </div>
  );
}
