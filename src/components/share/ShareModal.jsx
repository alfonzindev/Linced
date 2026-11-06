/* =========================================================
   FILE: src/components/share/ShareModal.jsx
   PURPOSE: Panel para configurar el enlace público de portafolio:
   qué proyectos se muestran, si es de solo lectura o permite
   sugerencias de edición, activar/desactivar el enlace, copiarlo,
   y revisar sugerencias enviadas por visitantes con rol Editor.
   ========================================================= */

import React, { useEffect, useState } from "react";
import {
  getShareForUser,
  saveShare,
  setShareActive,
  applyEditorSuggestion,
  discardEditorSuggestion,
} from "../../services/shareService";
import {
  XIcon,
  ShareIcon,
  CopyIcon,
  CheckIcon,
  EyeIcon,
  PencilIcon,
  LockIcon,
  AlertTriangleIcon,
} from "../icons/Icons";

export default function ShareModal({ isOpen, onClose, userId, ownerName, ownerPhotoURL, allProjects, showAlert }) {
  const [loading, setLoading] = useState(true);
  const [share, setShare] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [role, setRole] = useState("lector");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    getShareForUser(userId)
      .then((existing) => {
        setShare(existing);
        if (existing) {
          setSelectedIds(existing.projectIds || []);
          setRole(existing.role || "lector");
        } else {
          setSelectedIds(allProjects.map((p) => p.id));
          setRole("lector");
        }
      })
      .catch(() => showAlert("Error", "No se pudo cargar tu enlace de portafolio.", "error"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, userId]);

  if (!isOpen) return null;

  const toggleProject = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };

  const shareLink = share ? `${window.location.origin}${window.location.pathname}?share=${share.id}` : "";

  const handleSave = async (nextActive) => {
    if (selectedIds.length === 0) {
      showAlert("Selecciona proyectos", "Elige al menos un proyecto para compartir.", "warning");
      return;
    }
    setSaving(true);
    try {
      const newId = await saveShare(userId, ownerName, ownerPhotoURL, share?.id || null, {
        active: nextActive,
        role,
        projectIds: selectedIds,
        allProjects,
      });
      const refreshed = await getShareForUser(userId);
      setShare(refreshed || { id: newId, active: nextActive, role, projectIds: selectedIds, projectsSnapshot: [] });
      showAlert("Listo", nextActive ? "Tu enlace de portafolio está activo." : "Cambios guardados.", "success");
    } catch (error) {
      showAlert("Error", "No se pudo guardar el enlace de portafolio.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!share) return;
    setSaving(true);
    try {
      await setShareActive(share.id, !share.active);
      setShare((prev) => ({ ...prev, active: !prev.active }));
    } catch (error) {
      showAlert("Error", "No se pudo actualizar el estado del enlace.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const pendingSuggestions = (share?.projectsSnapshot || []).filter((p) => p.suggestion);

  const handleApplySuggestion = async (projectId) => {
    try {
      const projectsSnapshot = await applyEditorSuggestion(share.id, share, projectId);
      setShare((prev) => ({ ...prev, projectsSnapshot }));
      showAlert("Aplicado", "El cambio sugerido se aplicó a tu proyecto.", "success");
    } catch (error) {
      showAlert("Error", "No se pudo aplicar la sugerencia.", "error");
    }
  };

  const handleDiscardSuggestion = async (projectId) => {
    try {
      const projectsSnapshot = await discardEditorSuggestion(share.id, share, projectId);
      setShare((prev) => ({ ...prev, projectsSnapshot }));
    } catch (error) {
      showAlert("Error", "No se pudo descartar la sugerencia.", "error");
    }
  };

  return (
    <div className="modal-overlay fade-in" onClick={onClose}>
      <div className="modal-card modal-card-large share-modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <XIcon size={16} />
        </button>

        <div className="modal-icon" style={{ background: "var(--info-bg)", color: "var(--info-text)" }}>
          <ShareIcon size={20} />
        </div>
        <h3 className="modal-title">Compartir mi portafolio</h3>
        <p className="modal-message">
          Genera un enlace público que muestra únicamente los proyectos que elijas, sin el resto de LINced.
        </p>

        {loading ? (
          <div className="share-loading"><span className="spinner" /> Cargando...</div>
        ) : (
          <>
            {pendingSuggestions.length > 0 && (
              <div className="share-suggestions-box">
                <p className="share-suggestions-title">
                  <AlertTriangleIcon size={14} /> {pendingSuggestions.length} sugerencia(s) de edición pendientes
                </p>
                {pendingSuggestions.map((p) => (
                  <div key={p.id} className="share-suggestion-row">
                    <div>
                      <strong>{p.name}</strong>
                      <p className="text-muted" style={{ fontSize: "0.78rem" }}>
                        Propuesta: <em>{p.suggestion.name}</em> — {p.suggestion.description}
                      </p>
                    </div>
                    <div className="share-suggestion-actions">
                      <button className="btn btn-secondary btn-sm" onClick={() => handleApplySuggestion(p.id)}>Aplicar</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => handleDiscardSuggestion(p.id)}>Descartar</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="share-role-row">
              <span className="field-label" style={{ marginBottom: 0 }}>Permiso del enlace</span>
              <div className="share-role-toggle">
                <button className={role === "lector" ? "active" : ""} onClick={() => setRole("lector")}>
                  <EyeIcon size={14} /> Lector
                </button>
                <button className={role === "editor" ? "active" : ""} onClick={() => setRole("editor")}>
                  <PencilIcon size={14} /> Editor
                </button>
              </div>
            </div>
            {role === "editor" && (
              <p className="text-muted share-role-note">
                En modo Editor, los visitantes pueden proponer cambios de nombre y descripción; tú decides si
                se aplican a tu proyecto real desde este panel.
              </p>
            )}

            <div className="share-project-picker">
              <div className="section-heading" style={{ marginBottom: "0.5rem" }}>
                <span className="field-label" style={{ marginBottom: 0 }}>Proyectos a mostrar</span>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button className="link-accent" onClick={() => setSelectedIds(allProjects.map((p) => p.id))}>Todos</button>
                  <button className="link-accent" onClick={() => setSelectedIds([])}>Ninguno</button>
                </div>
              </div>
              <div className="share-project-list">
                {allProjects.map((p) => (
                  <label key={p.id} className="share-project-item">
                    <input type="checkbox" checked={selectedIds.includes(p.id)} onChange={() => toggleProject(p.id)} />
                    <span>{p.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {share && (
              <div className={`share-link-box ${share.active ? "" : "share-link-box-inactive"}`}>
                {share.active ? (
                  <>
                    <input readOnly value={shareLink} className="field-input" onFocus={(e) => e.target.select()} />
                    <button className="btn btn-secondary btn-sm" onClick={handleCopy}>
                      {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />} {copied ? "Copiado" : "Copiar"}
                    </button>
                  </>
                ) : (
                  <span className="text-muted" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <LockIcon size={14} /> El enlace está desactivado. Nadie puede verlo aunque lo tenga.
                  </span>
                )}
              </div>
            )}

            <div className="modal-actions" style={{ justifyContent: "space-between" }}>
              {share ? (
                <button className="btn btn-secondary" onClick={handleToggleActive} disabled={saving}>
                  <LockIcon size={14} /> {share.active ? "Desactivar enlace" : "Activar enlace"}
                </button>
              ) : <span />}
              <button className="btn btn-primary" onClick={() => handleSave(true)} disabled={saving}>
                {saving ? "Guardando..." : share ? "Actualizar enlace" : "Generar enlace"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
