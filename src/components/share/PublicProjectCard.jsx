/* =========================================================
   FILE: src/components/share/PublicProjectCard.jsx
   PURPOSE: Tarjeta de proyecto para el portafolio público. Es de
   solo lectura, salvo cuando el enlace tiene rol "Editor": en ese
   caso el visitante puede proponer un cambio de nombre/descripción
   (nunca escribe directamente sobre el proyecto real).
   ========================================================= */

import React, { useState } from "react";
import Badge from "../common/Badge";
import { getStatusConfig, getCategoryIcon } from "../../utils/constants";
import { ExternalLinkIcon, PencilIcon, XIcon, CheckIcon } from "../icons/Icons";

export default function PublicProjectCard({ project, canEdit, onSuggest }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [sent, setSent] = useState(!!project.suggestion);

  const statusConfig = getStatusConfig(project.state);
  const CategoryIcon = getCategoryIcon(project.category);
  const mainLink = (project.links || []).find((l) => l.isMain && l.url);

  const handleSend = () => {
    onSuggest(project.id, { name, description });
    setSent(true);
    setEditing(false);
  };

  return (
    <article className="project-card public-project-card">
      <div className="project-card-cover" style={{ background: "linear-gradient(135deg,#3b82f6,#7c3aed)" }}>
        {project.coverImage && <img src={project.coverImage} alt={project.name} loading="lazy" />}
        <div className="project-card-cover-overlay" />
        <span className="project-card-status">
          <Badge tone={statusConfig.tone}>{statusConfig.label}</Badge>
        </span>
        {canEdit && !editing && (
          <button className="public-edit-btn" onClick={() => setEditing(true)} title="Sugerir un cambio">
            <PencilIcon size={14} />
          </button>
        )}
      </div>

      <div className="project-card-body">
        {editing ? (
          <div className="public-edit-form">
            <input className="field-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre" />
            <textarea
              className="field-input"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descripción"
              style={{ resize: "vertical" }}
            />
            <div className="public-edit-actions">
              <button className="btn btn-secondary btn-sm" onClick={() => setEditing(false)}>
                <XIcon size={13} /> Cancelar
              </button>
              <button className="btn btn-primary btn-sm" onClick={handleSend}>
                <CheckIcon size={13} /> Enviar sugerencia
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="project-card-head">
              <div className="project-card-title-row">
                <CategoryIcon size={16} />
                <h3>{project.name}</h3>
              </div>
            </div>

            <p className="project-card-description">{project.description || "Sin descripción."}</p>

            {sent && <span className="chip" style={{ alignSelf: "flex-start" }}>Sugerencia enviada al propietario</span>}

            <div className="project-card-tags">
              <span className="chip chip-strong">{project.category || "Sin categoría"}</span>
              {project.subtopic && <span className="chip">{project.subtopic}</span>}
              {(project.technologies || []).slice(0, 3).map((t) => (
                <span className="chip" key={t}>{t}</span>
              ))}
            </div>

            <div className="project-card-footer">
              <span className="text-muted">Proyecto destacado</span>
              {mainLink && (
                <a href={mainLink.url} target="_blank" rel="noopener noreferrer" className="project-card-open-link">
                  Abrir sistema <ExternalLinkIcon size={13} />
                </a>
              )}
            </div>
          </>
        )}
      </div>
    </article>
  );
}
