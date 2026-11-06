/* =========================================================
   FILE: src/pages/ProjectDetail.jsx
   PURPOSE: Vista detallada de un proyecto con edición en línea y
   auto-guardado (debounce), gestión de enlaces (con enlace
   principal), documentos en Storage, favorito y envío a papelera.
   ========================================================= */

import React, { useCallback, useRef, useState } from "react";
import {
  updateProjectField,
  uploadProjectDocument,
  uploadProjectCover,
  moveToTrash,
  toggleFavoriteProject,
  deleteProjectDocument,
} from "../services/projectService";
import { debounce } from "../utils/debounce";
import Badge from "../components/common/Badge";
import AutosaveIndicator from "../components/common/AutosaveIndicator";
import ConfirmModal from "../components/common/ConfirmModal";
import { getStatusConfig, PROJECT_STATES } from "../utils/constants";
import {
  ArrowLeftIcon,
  StarIcon,
  TrashIcon,
  ExternalLinkIcon,
  PlusIcon,
  XIcon,
  UploadIcon,
  FileTextIcon,
  LinkIcon,
  ImageIcon,
} from "../components/icons/Icons";

export default function ProjectDetail({ userId, project, onBack, onChanged, showAlert, onOpenSystem }) {
  const [data, setData] = useState(project);
  const [status, setStatus] = useState("idle");
  const [previewUrl, setPreviewUrl] = useState(null);
  const [confirmTrash, setConfirmTrash] = useState(false);
  const lastActivityLog = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSave = useCallback(
    debounce(async (updatedFields) => {
      setStatus("saving");
      try {
        await updateProjectField(project.id, updatedFields);
        setStatus("idle");
        // Registrar actividad como máximo una vez cada 60s por sesión de edición
        const now = Date.now();
        if (now - lastActivityLog.current > 60000) {
          lastActivityLog.current = now;
          import("../services/activityService").then(({ logActivity }) =>
            logActivity(userId, { type: "updated", projectId: project.id, projectName: data.name })
          );
        }
        onChanged?.();
      } catch (err) {
        setStatus("error");
        showAlert("Error", "No se pudieron guardar los cambios automáticamente.", "error");
      }
    }, 900),
    [project.id, userId]
  );

  const handleChange = (field, value) => {
    setData((prev) => ({ ...prev, [field]: value }));
    setStatus("typing");
    debouncedSave({ [field]: value });
  };

  const handleTechChange = (value) => {
    const techs = value
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    setData((prev) => ({ ...prev, technologies: techs }));
    setStatus("typing");
    debouncedSave({ technologies: techs });
  };

  const handleLinkChange = (index, field, value) => {
    const newLinks = data.links.map((l, i) => (i === index ? { ...l, [field]: value } : l));
    setData((prev) => ({ ...prev, links: newLinks }));
    debouncedSave({ links: newLinks });
  };

  const addLink = () => {
    const newLinks = [...(data.links || []), { id: Date.now().toString(), title: "", url: "", isMain: false }];
    setData((prev) => ({ ...prev, links: newLinks }));
    debouncedSave({ links: newLinks });
  };

  const removeLink = (index) => {
    const newLinks = data.links.filter((_, i) => i !== index);
    setData((prev) => ({ ...prev, links: newLinks }));
    debouncedSave({ links: newLinks });
  };

  const setMainLink = (index) => {
    const newLinks = data.links.map((link, i) => ({ ...link, isMain: i === index }));
    setData((prev) => ({ ...prev, links: newLinks }));
    updateProjectField(project.id, { links: newLinks });
    showAlert("Actualizado", "Se estableció el nuevo enlace principal.", "success");
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setStatus("saving");
    try {
      const docItem = await uploadProjectDocument(userId, project.id, data.name, file);
      const newDocs = [...(data.documents || []), docItem];
      setData((prev) => ({ ...prev, documents: newDocs }));
      await updateProjectField(project.id, { documents: newDocs });
      setStatus("idle");
      onChanged?.();
    } catch (err) {
      setStatus("error");
      showAlert("Error", "No se pudo subir el documento.", "error");
    } finally {
      e.target.value = "";
    }
  };

  const handleDeleteDoc = async (docItem) => {
    try {
      const newDocs = await deleteProjectDocument(data, docItem);
      setData((prev) => ({ ...prev, documents: newDocs }));
      onChanged?.();
    } catch (err) {
      showAlert("Error", "No se pudo eliminar el documento.", "error");
    }
  };

  const handleToggleFavorite = async () => {
    const next = await toggleFavoriteProject(userId, data);
    setData((prev) => ({ ...prev, favorite: next }));
    onChanged?.();
  };

  const handleConfirmTrash = async () => {
    await moveToTrash(userId, data);
    setConfirmTrash(false);
    onChanged?.();
    onBack();
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setStatus("saving");
    try {
      const url = await uploadProjectCover(project.id, file);
      setData((prev) => ({ ...prev, coverImage: url }));
      await updateProjectField(project.id, { coverImage: url });
      setStatus("idle");
      onChanged?.();
    } catch (err) {
      setStatus("error");
      showAlert("Error", "No se pudo subir la imagen de portada.", "error");
    } finally {
      e.target.value = "";
    }
  };

  const handleCoverUrlChange = (value) => {
    setData((prev) => ({ ...prev, coverImage: value }));
    setStatus("typing");
    debouncedSave({ coverImage: value });
  };

  const mainLink = data.links?.find((l) => l.isMain && l.url);
  const statusConfig = getStatusConfig(data.state);

  return (
    <div className="project-detail-page fade-in">
      <div className="project-detail-topbar">
        <button className="link-accent" onClick={onBack}>
          <ArrowLeftIcon size={15} /> Volver
        </button>

        <div className="project-detail-topbar-actions">
          <AutosaveIndicator status={status} />
          <button className={`icon-btn ${data.favorite ? "icon-btn-active" : ""}`} onClick={handleToggleFavorite} title="Favorito">
            <StarIcon size={16} filled={data.favorite} />
          </button>
          <button className="btn btn-danger btn-sm" onClick={() => setConfirmTrash(true)}>
            <TrashIcon size={14} /> Mover a papelera
          </button>
        </div>
      </div>

      <div className="project-detail-hero surface-card">
        <div className="project-detail-hero-top">
          <Badge tone={statusConfig.tone}>{statusConfig.label}</Badge>
          {mainLink && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (onOpenSystem) {
                  onOpenSystem(mainLink.url, data.name);
                } else {
                  window.open(mainLink.url, "_blank", "noopener,noreferrer");
                }
              }}
            >
              Abrir Sistema <ExternalLinkIcon size={15} />
            </button>
          )}
        </div>

        {data.coverImage && (
          <div className="project-detail-cover-preview">
            <img src={data.coverImage} alt="Portada del proyecto" />
          </div>
        )}

        <input
          className="project-detail-title-input"
          value={data.name}
          onChange={(e) => handleChange("name", e.target.value)}
          placeholder="Nombre del proyecto..."
        />
        <textarea
          className="project-detail-description-input"
          value={data.description}
          onChange={(e) => handleChange("description", e.target.value)}
          placeholder="Descripción breve del proyecto..."
          rows={2}
        />

        {!mainLink && (
          <p className="text-muted" style={{ fontSize: "0.8rem" }}>
            Configura un enlace y márcalo como principal para habilitar el acceso directo.
          </p>
        )}
      </div>

      <div className="surface-card section-block">
        <div className="section-heading">
          <h3>Imagen de portada</h3>
        </div>
        <div className="cover-input-row">
          <div style={{ flex: 1 }}>
            <label className="field-label">
              <ImageIcon size={13} /> URL de la imagen
            </label>
            <input
              className="field-input"
              value={data.coverImage || ""}
              onChange={(e) => handleCoverUrlChange(e.target.value)}
              placeholder="https://... (enlace directo a la imagen)"
            />
          </div>
          <span className="text-muted cover-input-or">o</span>
          <label className="btn btn-secondary" style={{ cursor: "pointer" }}>
            <UploadIcon size={14} /> Subir imagen
            <input type="file" accept="image/*" onChange={handleCoverUpload} hidden />
          </label>
        </div>
      </div>

      <div className="project-detail-grid">
        <div className="surface-card section-block">
          <h3>Información general</h3>
          <div className="settings-form-grid">
            <div>
              <label className="field-label">Categoría</label>
              <input className="field-input" value={data.category || ""} onChange={(e) => handleChange("category", e.target.value)} />
            </div>
            <div>
              <label className="field-label">Subtema / Etiqueta</label>
              <input className="field-input" value={data.subtopic || ""} onChange={(e) => handleChange("subtopic", e.target.value)} />
            </div>
            <div>
              <label className="field-label">Estado</label>
              <select className="field-input" value={data.state || ""} onChange={(e) => handleChange("state", e.target.value)}>
                {PROJECT_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Tecnologías (separadas por coma)</label>
              <input
                className="field-input"
                defaultValue={(data.technologies || []).join(", ")}
                onChange={(e) => handleTechChange(e.target.value)}
                placeholder="React, Firebase, Node.js"
              />
            </div>
          </div>
        </div>

        <div className="surface-card section-block">
          <div className="section-heading">
            <h3>Enlaces del proyecto</h3>
            <button className="link-accent" onClick={addLink}>
              <PlusIcon size={14} /> Agregar enlace
            </button>
          </div>

          {(data.links || []).map((link, idx) => (
            <div key={link.id || idx} className="link-row">
              <LinkIcon size={15} />
              <input
                className="field-input"
                style={{ maxWidth: 180 }}
                value={link.title}
                onChange={(e) => handleLinkChange(idx, "title", e.target.value)}
                placeholder="Título del enlace"
              />
              <input
                className="field-input"
                value={link.url}
                onChange={(e) => handleLinkChange(idx, "url", e.target.value)}
                placeholder="https://..."
              />
              <button
                className={`chip ${link.isMain ? "chip-strong" : ""}`}
                style={{ cursor: "pointer", border: "none" }}
                onClick={() => setMainLink(idx)}
              >
                {link.isMain ? "Principal" : "Hacer principal"}
              </button>
              {link.url && (
                <button
                  type="button"
                  className="icon-btn"
                  title="Abrir sistema"
                  onClick={() => {
                    if (onOpenSystem) onOpenSystem(link.url, link.title || data.name);
                    else window.open(link.url, "_blank");
                  }}
                >
                  <ExternalLinkIcon size={14} />
                </button>
              )}
              <button className="icon-btn" onClick={() => removeLink(idx)}>
                <XIcon size={14} />
              </button>
            </div>
          ))}
        </div>

        <div className="surface-card section-block">
          <div className="section-heading">
            <h3>Documentos</h3>
            <label className="btn btn-secondary btn-sm" style={{ cursor: "pointer" }}>
              <UploadIcon size={14} /> Subir archivo
              <input type="file" accept=".pdf,.doc,.docx" onChange={handleFileUpload} hidden />
            </label>
          </div>

          {(data.documents || []).length === 0 ? (
            <p className="text-muted" style={{ fontSize: "0.85rem" }}>Aún no hay documentos en este proyecto.</p>
          ) : (
            (data.documents || []).map((docItem) => (
              <div key={docItem.id} className="document-row">
                <span className="document-row-icon"><FileTextIcon size={16} /></span>
                <div className="document-row-info">
                  <strong>{docItem.name}</strong>
                </div>
                <div className="document-row-actions">
                  <button className="icon-btn" onClick={() => setPreviewUrl(docItem.url)} title="Vista previa">
                    <ExternalLinkIcon size={14} />
                  </button>
                  <button className="icon-btn" onClick={() => handleDeleteDoc(docItem)} title="Eliminar">
                    <XIcon size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {previewUrl && (
        <div className="modal-overlay fade-in" onClick={() => setPreviewUrl(null)}>
          <div className="modal-card modal-card-large" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setPreviewUrl(null)}>
              <XIcon size={16} />
            </button>
            <h3 className="modal-title" style={{ marginBottom: "0.75rem" }}>Vista previa del documento</h3>
            <iframe src={previewUrl} title="Vista previa" className="document-preview-frame" />
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={confirmTrash}
        title="Mover a la papelera"
        message="El proyecto estará disponible durante 24 horas para restaurarlo antes de eliminarse definitivamente."
        type="warning"
        onClose={() => setConfirmTrash(false)}
        onConfirm={handleConfirmTrash}
        confirmLabel="Mover a papelera"
        cancelLabel="Cancelar"
      />
    </div>
  );
}
