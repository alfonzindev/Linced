/* =========================================================
   FILE: src/pages/Projects.jsx
   PURPOSE: Vista completa de "Mis Proyectos" / "Favoritos" con
   filtro por estado, la grilla de tarjetas premium y — solo en
   "Mis Proyectos" — el botón para compartir un portafolio público.
   ========================================================= */

import React, { useMemo, useState } from "react";
import ProjectsGrid from "../components/dashboard/ProjectsGrid";
import ShareModal from "../components/share/ShareModal";
import { PlusIcon, ShareIcon } from "../components/icons/Icons";
import { PROJECT_STATES } from "../utils/constants";

export default function Projects({
  title,
  projects,
  onOpenProject,
  onToggleFavorite,
  onTrashProject,
  onCreateProject,
  isFavoritesView = false,
  allProjects,
  userId,
  ownerName,
  ownerPhotoURL,
  showAlert,
  onOpenSystem,
}) {
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [shareOpen, setShareOpen] = useState(false);

  const filtered = useMemo(() => {
    if (statusFilter === "Todos") return projects;
    return projects.filter((p) => p.state === statusFilter);
  }, [projects, statusFilter]);

  return (
    <div className="projects-page fade-in">
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          <p className="text-muted">
            {projects.length} {projects.length === 1 ? "proyecto" : "proyectos"} en esta vista.
          </p>
        </div>
        {!isFavoritesView && (
          <div style={{ display: "flex", gap: "0.6rem" }}>
            <button className="btn btn-secondary" onClick={() => setShareOpen(true)}>
              <ShareIcon size={16} /> Compartir
            </button>
            <button className="btn btn-primary" onClick={onCreateProject}>
              <PlusIcon size={16} /> Nuevo Proyecto
            </button>
          </div>
        )}
      </div>

      <div className="filter-row scroll-hidden">
        <button
          className={`filter-chip ${statusFilter === "Todos" ? "filter-chip-active" : ""}`}
          onClick={() => setStatusFilter("Todos")}
        >
          Todos
        </button>
        {PROJECT_STATES.map((state) => (
          <button
            key={state}
            className={`filter-chip ${statusFilter === state ? "filter-chip-active" : ""}`}
            onClick={() => setStatusFilter(state)}
          >
            {state}
          </button>
        ))}
      </div>

      <ProjectsGrid
        projects={filtered}
        onOpen={onOpenProject}
        onToggleFavorite={onToggleFavorite}
        onTrash={onTrashProject}
        onOpenSystem={onOpenSystem}
        emptyTitle={isFavoritesView ? "Sin favoritos todavía" : "No se encontraron proyectos"}
        emptyDescription={
          isFavoritesView
            ? "Marca proyectos como favoritos para verlos aquí."
            : "Ajusta el filtro o crea un nuevo proyecto."
        }
      />

      {!isFavoritesView && (
        <ShareModal
          isOpen={shareOpen}
          onClose={() => setShareOpen(false)}
          userId={userId}
          ownerName={ownerName}
          ownerPhotoURL={ownerPhotoURL}
          allProjects={allProjects}
          showAlert={showAlert}
        />
      )}
    </div>
  );
}
