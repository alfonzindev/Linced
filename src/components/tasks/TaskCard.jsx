/* =========================================================
   FILE: src/components/tasks/TaskCard.jsx
   PURPOSE: Tarjeta de tarea enriquecida con auto-guardado en vivo:
   sprints, prioridades, checklist con barra de progreso, comentarios,
   archivos adjuntos y documentos vinculados por referencia.
   ========================================================= */

import React, { useCallback, useEffect, useRef, useState } from "react";
import Badge from "../common/Badge";
import AutosaveIndicator from "../common/AutosaveIndicator";
import TaskChecklist from "./TaskChecklist";
import TaskComments from "./TaskComments";
import TaskDocumentPickerModal from "./TaskDocumentPickerModal";
import {
  updateTaskField,
  uploadTaskAttachment,
  deleteTaskAttachment,
  deleteTask,
  addChecklistItem,
  toggleChecklistItem,
  deleteChecklistItem,
  editChecklistItem,
  addTaskComment,
  editTaskComment,
  deleteTaskComment,
  linkFileToTask,
  unlinkFileFromTask,
} from "../../services/taskService";
import { debounce } from "../../utils/debounce";
import {
  getTaskStatusConfig,
  TASK_STATES,
  TASK_PRIORITIES,
  TASK_PRIORITY_KEYS,
  formatBytes,
} from "../../utils/constants";
import {
  ChevronDownIcon,
  ClipboardIcon,
  TrashIcon,
  UsersIcon,
  PaperclipIcon,
  UploadIcon,
  XIcon,
  ExternalLinkIcon,
  ClockIcon,
  PlusIcon,
  FileTextIcon,
} from "../icons/Icons";

const toDateTimeLocal = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function TaskCard({
  task,
  projects,
  expanded,
  onToggleExpand,
  onChanged,
  onDeleted,
  showAlert,
  highlighted,
  onOpenSystem,
  currentUser,
  profile,
}) {
  const [data, setData] = useState(task);
  const [status, setStatus] = useState("idle");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const cardRef = useRef(null);

  const relatedProject = projects?.find((p) => p.id === data.projectId);
  const relatedMainLink =
    relatedProject?.links?.find((l) => l.isMain && l.url) ||
    relatedProject?.links?.find((l) => l.url);

  useEffect(() => {
    setData(task);
  }, [task]);

  useEffect(() => {
    if (highlighted && cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlighted]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSave = useCallback(
    debounce(async (fields) => {
      setStatus("saving");
      try {
        await updateTaskField(task.id, fields);
        setStatus("idle");
        onChanged?.();
      } catch (err) {
        setStatus("error");
      }
    }, 800),
    [task.id]
  );

  const handleChange = (field, value) => {
    setData((prev) => ({ ...prev, [field]: value }));
    setStatus("typing");
    debouncedSave({ [field]: value });
  };

  const handleMembersChange = (value) => {
    const members = value
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);
    setData((prev) => ({ ...prev, members }));
    debouncedSave({ members });
  };

  const handleProjectChange = (projectId) => {
    const project = projects.find((p) => p.id === projectId);
    const fields = {
      projectId: projectId || null,
      projectName: project ? project.name : "",
    };
    setData((prev) => ({ ...prev, ...fields }));
    debouncedSave(fields);
  };

  // Subir adjunto directo físico
  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setStatus("saving");
    try {
      const attachment = await uploadTaskAttachment(task.id, file);
      const attachments = [...(data.attachments || []), attachment];
      setData((prev) => ({ ...prev, attachments }));
      await updateTaskField(task.id, { attachments });
      setStatus("idle");
      onChanged?.();
    } catch (err) {
      setStatus("error");
      showAlert?.("Error", "No se pudo subir el archivo.", "error");
    } finally {
      e.target.value = "";
    }
  };

  const handleDeleteAttachment = async (attachment) => {
    try {
      const remaining = await deleteTaskAttachment(data, attachment);
      setData((prev) => ({ ...prev, attachments: remaining }));
      onChanged?.();
    } catch (err) {
      showAlert?.("Error", "No se pudo eliminar el archivo.", "error");
    }
  };

  // Vincular documentos de la biblioteca
  const handleConfirmLinkDocuments = async (selectedFiles) => {
    let currentList = data.linkedFiles || [];
    for (const f of selectedFiles) {
      currentList = await linkFileToTask(task.id, currentList, f);
    }
    setData((prev) => ({ ...prev, linkedFiles: currentList }));
    onChanged?.();
  };

  const handleUnlinkFile = async (fileId) => {
    const updated = await unlinkFileFromTask(task.id, data.linkedFiles || [], fileId);
    setData((prev) => ({ ...prev, linkedFiles: updated }));
    onChanged?.();
  };

  // Checklist handlers
  const handleAddChecklist = async (title) => {
    const nextList = await addChecklistItem(task.id, data.checklist || [], title);
    setData((prev) => ({ ...prev, checklist: nextList }));
    onChanged?.();
  };

  const handleToggleChecklist = async (itemId) => {
    const nextList = await toggleChecklistItem(task.id, data.checklist || [], itemId);
    setData((prev) => ({ ...prev, checklist: nextList }));
    onChanged?.();
  };

  const handleDeleteChecklist = async (itemId) => {
    const nextList = await deleteChecklistItem(task.id, data.checklist || [], itemId);
    setData((prev) => ({ ...prev, checklist: nextList }));
    onChanged?.();
  };

  const handleEditChecklist = async (itemId, newTitle) => {
    const nextList = await editChecklistItem(task.id, data.checklist || [], itemId, newTitle);
    setData((prev) => ({ ...prev, checklist: nextList }));
    onChanged?.();
  };

  // Comments handlers
  const handleAddComment = async (commentPayload) => {
    const nextComments = await addTaskComment(task.id, data.comments || [], commentPayload);
    setData((prev) => ({ ...prev, comments: nextComments }));
    onChanged?.();
  };

  const handleEditComment = async (commentId, newText) => {
    const nextComments = await editTaskComment(task.id, data.comments || [], commentId, newText);
    setData((prev) => ({ ...prev, comments: nextComments }));
    onChanged?.();
  };

  const handleDeleteComment = async (commentId) => {
    const nextComments = await deleteTaskComment(task.id, data.comments || [], commentId);
    setData((prev) => ({ ...prev, comments: nextComments }));
    onChanged?.();
  };

  const handleDelete = async () => {
    try {
      await deleteTask(data);
      setConfirmDelete(false);
      onDeleted?.(task.id);
    } catch (err) {
      showAlert?.("Error", "No se pudo eliminar la tarea.", "error");
    }
  };

  const statusConfig = getTaskStatusConfig(data.status);
  const priorityConfig = TASK_PRIORITIES[data.priority] || TASK_PRIORITIES.Media;
  const isOverdue =
    data.dueDate &&
    data.status !== "Completada" &&
    new Date(data.dueDate).getTime() < Date.now();

  const checklistTotal = data.checklist?.length || 0;
  const checklistDone = data.checklist?.filter((c) => c.completed).length || 0;

  return (
    <div
      ref={cardRef}
      className={`task-card ${expanded ? "task-card-expanded" : ""} ${
        highlighted ? "task-card-highlight" : ""
      }`}
    >
      <button className="task-card-summary" onClick={onToggleExpand}>
        <span className="task-card-checkbox">
          <ClipboardIcon size={15} />
        </span>
        <span className="task-card-title-block">
          <strong>{data.title || "Tarea sin título"}</strong>
          <span className="task-card-meta">
            {data.projectName && <span>{data.projectName} · </span>}
            {data.sprint && <span className="badge badge-info" style={{ fontSize: "0.7rem", padding: "1px 6px" }}>Sprint: {data.sprint}</span>}
            {relatedMainLink && onOpenSystem && (
              <span
                role="button"
                className="link-accent"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.2rem",
                  cursor: "pointer",
                  fontWeight: 600,
                  marginRight: "0.4rem",
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenSystem(
                    relatedMainLink.url,
                    relatedProject?.name || data.projectName
                  );
                }}
                title={`Abrir sistema de ${relatedProject?.name || data.projectName}`}
              >
                Abrir sistema <ExternalLinkIcon size={11} />
              </span>
            )}
            {data.dueDate ? (
              <span className={isOverdue ? "task-overdue-text" : ""}>
                <ClockIcon size={11} />{" "}
                {new Date(data.dueDate).toLocaleString("es-PE", {
                  day: "2-digit",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            ) : (
              "Sin fecha límite"
            )}
            {checklistTotal > 0 && (
              <span className="text-muted" style={{ marginLeft: "0.4rem" }}>
                ✓ {checklistDone}/{checklistTotal}
              </span>
            )}
          </span>
        </span>

        <Badge tone={priorityConfig.tone}>{data.priority || "Media"}</Badge>
        <Badge tone={isOverdue ? "danger" : statusConfig.tone}>
          {isOverdue ? "Vencida" : statusConfig.label}
        </Badge>
        <ChevronDownIcon
          size={16}
          className={`task-card-chevron ${expanded ? "task-card-chevron-open" : ""}`}
        />
      </button>

      {expanded && (
        <div className="task-card-body fade-in">
          <div className="task-card-body-head">
            <input
              className="task-title-input"
              value={data.title}
              onChange={(e) => handleChange("title", e.target.value)}
              placeholder="Título de la tarea..."
            />
            <AutosaveIndicator status={status} />
          </div>

          <textarea
            className="field-input"
            rows={3}
            value={data.description}
            onChange={(e) => handleChange("description", e.target.value)}
            placeholder="Descripción o detalles de la tarea..."
            style={{ resize: "vertical" }}
          />

          <div className="settings-form-grid">
            <div>
              <label className="field-label">Estado</label>
              <select
                className="field-input"
                value={data.status}
                onChange={(e) => handleChange("status", e.target.value)}
              >
                {TASK_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label">Prioridad</label>
              <select
                className="field-input"
                value={data.priority || "Media"}
                onChange={(e) => handleChange("priority", e.target.value)}
              >
                {TASK_PRIORITY_KEYS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label">Sprint</label>
              <input
                className="field-input"
                placeholder="Ej. Sprint 1, Q3..."
                value={data.sprint || ""}
                onChange={(e) => handleChange("sprint", e.target.value)}
              />
            </div>

            <div>
              <label className="field-label">Rol / Responsable</label>
              <input
                className="field-input"
                placeholder="Ej. Frontend, Diseñador..."
                value={data.role || ""}
                onChange={(e) => handleChange("role", e.target.value)}
              />
            </div>

            <div>
              <label className="field-label">Fecha de inicio</label>
              <input
                type="datetime-local"
                className="field-input"
                value={toDateTimeLocal(data.startDate)}
                onChange={(e) =>
                  handleChange(
                    "startDate",
                    e.target.value ? new Date(e.target.value).toISOString() : null
                  )
                }
              />
            </div>

            <div>
              <label className="field-label">Fecha y hora límite</label>
              <input
                type="datetime-local"
                className="field-input"
                value={toDateTimeLocal(data.dueDate)}
                onChange={(e) =>
                  handleChange(
                    "dueDate",
                    e.target.value ? new Date(e.target.value).toISOString() : null
                  )
                }
              />
            </div>

            <div>
              <label className="field-label">
                <UsersIcon size={13} /> Integrantes asignados (separados por coma)
              </label>
              <input
                className="field-input"
                defaultValue={(data.members || []).join(", ")}
                onChange={(e) => handleMembersChange(e.target.value)}
                placeholder="Ej. Ana, Carlos, Luis..."
              />
            </div>

            <div>
              <label className="field-label">Proyecto vinculado</label>
              <select
                className="field-input"
                value={data.projectId || ""}
                onChange={(e) => handleProjectChange(e.target.value)}
              >
                <option value="">Sin proyecto</option>
                {projects?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* CHECKLIST */}
          <TaskChecklist
            checklist={data.checklist || []}
            onAdd={handleAddChecklist}
            onToggle={handleToggleChecklist}
            onEdit={handleEditChecklist}
            onDelete={handleDeleteChecklist}
          />

          {/* ARCHIVOS VINCULADOS DE DOCUMENTOS */}
          <div className="task-attachments-section">
            <div className="task-attachments-head">
              <label className="field-label">
                <PaperclipIcon size={13} /> Documentos vinculados de la biblioteca (
                {data.linkedFiles?.length || 0})
              </label>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setIsPickerOpen(true)}
              >
                <PlusIcon size={13} /> Vincular desde Documentos
              </button>
            </div>

            {(data.linkedFiles || []).length > 0 && (
              <div className="task-attachments-list">
                {data.linkedFiles.map((file) => (
                  <div key={file.id} className="task-attachment-pill">
                    <FileTextIcon size={13} className="text-accent" />
                    <span className="task-attachment-name" title={file.name}>
                      {file.name}
                    </span>
                    <small className="text-muted">({formatBytes(file.size)})</small>
                    <a
                      href={file.downloadURL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="task-attachment-link"
                      title="Abrir"
                    >
                      <ExternalLinkIcon size={12} />
                    </a>
                    <button
                      type="button"
                      className="task-attachment-del"
                      onClick={() => handleUnlinkFile(file.id)}
                      title="Desvincular"
                    >
                      <XIcon size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ADJUNTOS DIRECTOS */}
          <div className="task-attachments-section">
            <div className="task-attachments-head">
              <label className="field-label">
                <UploadIcon size={13} /> Adjuntos directos ({data.attachments?.length || 0})
              </label>
              <label className="btn btn-secondary btn-sm" style={{ cursor: "pointer" }}>
                <UploadIcon size={13} /> Subir archivo directo
                <input
                  type="file"
                  onChange={handleUpload}
                  style={{ display: "none" }}
                />
              </label>
            </div>

            {(data.attachments || []).length > 0 && (
              <div className="task-attachments-list">
                {data.attachments.map((file) => (
                  <div key={file.id} className="task-attachment-pill">
                    <span className="task-attachment-name" title={file.name}>
                      {file.name}
                    </span>
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="task-attachment-link"
                      title="Abrir archivo"
                    >
                      <ExternalLinkIcon size={12} />
                    </a>
                    <button
                      type="button"
                      className="task-attachment-del"
                      onClick={() => handleDeleteAttachment(file)}
                      title="Eliminar archivo"
                    >
                      <XIcon size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* COMENTARIOS */}
          <TaskComments
            comments={data.comments || []}
            currentUser={currentUser}
            profile={profile}
            onAddComment={handleAddComment}
            onEditComment={handleEditComment}
            onDeleteComment={handleDeleteComment}
          />

          {/* FOOTER DE LA TARJETA */}
          <div className="task-card-footer">
            {confirmDelete ? (
              <div className="confirm-delete-row">
                <span>¿Eliminar esta tarea?</span>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={handleDelete}
                >
                  Sí, eliminar
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => setConfirmDelete(true)}
              >
                <TrashIcon size={14} /> Eliminar tarea
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modal de selección de documentos */}
      <TaskDocumentPickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        userId={data.userId}
        currentlyLinkedIds={(data.linkedFiles || []).map((f) => f.id)}
        onConfirmLink={handleConfirmLinkDocuments}
      />
    </div>
  );
}
