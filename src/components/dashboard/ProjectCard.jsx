/* =========================================================
   FILE: src/components/dashboard/ProjectCard.jsx
   PURPOSE: Tarjeta de proyecto con apariencia premium: portada,
   estado, descripción, categoría/subtema, tecnologías, fecha de
   actualización y menú de opciones. Un clic abre la vista detallada;
   el botón de enlace usa siempre el enlace principal del proyecto.
   ========================================================= */

import React, { useEffect, useRef, useState } from "react";
import Badge from "../common/Badge";
import {
  MoreVerticalIcon,
  ExternalLinkIcon,
  StarIcon,
  TrashIcon,
  ChevronRightIcon,
} from "../icons/Icons";
import { getStatusConfig, getCategoryIcon } from "../../utils/constants";
import { timeAgo } from "../../utils/dateUtils";

const GRADIENTS = [
  "linear-gradient(135deg,#c9a86a 0%,#e8d9bd 100%)",
  "linear-gradient(135deg,#1e293b 0%,#334155 100%)",
  "linear-gradient(135deg,#3b82f6 0%,#60a5fa 100%)",
  "linear-gradient(135deg,#7c3aed 0%,#a78bfa 100%)",
  "linear-gradient(135deg,#0f766e 0%,#2dd4bf 100%)",
];

const gradientFor = (seed = "") => {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
};

export default function ProjectCard({ project, onOpen, onToggleFavorite, onTrash, onOpenSystem }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const statusConfig = getStatusConfig(project.state);
  const CategoryIcon = getCategoryIcon(project.category);
  const mainLink = project.links?.find((l) => l.isMain && l.url);

  const handleOpenSystemLink = (e) => {
    if (e) e.stopPropagation();
    if (!mainLink?.url) return;
    if (onOpenSystem) {
      onOpenSystem(mainLink.url, project.name);
    } else {
      window.open(mainLink.url, "_blank", "noopener,noreferrer");
    }
  };

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  return (
    <article className="project-card" onClick={() => onOpen(project)}>
      <div className="project-card-cover" style={{ background: gradientFor(project.name) }}>
        {project.coverImage && (
          <img src={project.coverImage} alt={project.name} loading="lazy" />
        )}
        <div className="project-card-cover-overlay" />
        <span className="project-card-status">
          <Badge tone={statusConfig.tone}>{statusConfig.label}</Badge>
        </span>
      </div>

      <div className="project-card-body">
        <div className="project-card-head">
          <div className="project-card-title-row">
            <CategoryIcon size={16} />
            <h3>{project.name}</h3>
          </div>

          <div className="project-card-menu" ref={menuRef} onClick={(e) => e.stopPropagation()}>
            <button className="icon-btn icon-btn-flat" onClick={() => setMenuOpen((v) => !v)} aria-label="Más opciones">
              <MoreVerticalIcon size={16} />
            </button>
            {menuOpen && (
              <div className="project-card-dropdown fade-in">
                <button onClick={() => { onOpen(project); setMenuOpen(false); }}>
                  <ChevronRightIcon size={14} /> Ver detalle
                </button>
                <button onClick={() => { onToggleFavorite(project); setMenuOpen(false); }}>
                  <StarIcon size={14} filled={project.favorite} /> {project.favorite ? "Quitar favorito" : "Marcar favorito"}
                </button>
                {mainLink && (
                  <button
                    type="button"
                    onClick={(e) => {
                      setMenuOpen(false);
                      handleOpenSystemLink(e);
                    }}
                  >
                    <ExternalLinkIcon size={14} /> Abrir sistema
                  </button>
                )}
                <button className="dropdown-danger" onClick={() => { onTrash(project); setMenuOpen(false); }}>
                  <TrashIcon size={14} /> Mover a papelera
                </button>
              </div>
            )}
          </div>
        </div>

        <p className="project-card-description">{project.description || "Sin descripción todavía."}</p>

        <div className="project-card-tags">
          <span className="chip chip-strong">{project.category || "Sin categoría"}</span>
          {project.subtopic && <span className="chip">{project.subtopic}</span>}
          {(project.technologies || []).slice(0, 3).map((tech) => (
            <span className="chip" key={tech}>{tech}</span>
          ))}
        </div>

        <div className="project-card-footer">
          <span className="text-muted">Actualizado {timeAgo(project.updatedAt)}</span>
          {mainLink && (
            <button
              type="button"
              className="project-card-open-link"
              onClick={handleOpenSystemLink}
            >
              Abrir sistema <ExternalLinkIcon size={13} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
