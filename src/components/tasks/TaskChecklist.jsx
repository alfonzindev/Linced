/* =========================================================
   FILE: src/components/tasks/TaskChecklist.jsx
   PURPOSE: Subtareas y checklist para tareas con barra de progreso,
   conteo completado y edición rápida.
   ========================================================= */

import React, { useState } from "react";
import {
  CheckSquareIcon,
  SquareIcon,
  PlusIcon,
  XIcon,
  PencilIcon,
  CheckIcon,
} from "../icons/Icons";

export default function TaskChecklist({
  checklist = [],
  onToggle,
  onAdd,
  onEdit,
  onDelete,
}) {
  const [newTitle, setNewTitle] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState("");

  const total = checklist.length;
  const completedCount = checklist.filter((item) => item.completed).length;
  const percentage = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAdd(newTitle.trim());
    setNewTitle("");
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditingText(item.title);
  };

  const handleSaveEdit = (itemId) => {
    if (editingText.trim()) {
      onEdit(itemId, editingText.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="task-checklist-section">
      <div className="checklist-header">
        <div className="checklist-title-wrap">
          <CheckSquareIcon size={16} />
          <strong>Checklist de subtareas</strong>
          <span className="text-muted checklist-counter">
            ({completedCount}/{total})
          </span>
        </div>
        <span className="checklist-percentage">{percentage}%</span>
      </div>

      {total > 0 && (
        <div className="storage-progress-track checklist-progress-track">
          <div
            className="storage-progress-fill"
            style={{
              width: `${percentage}%`,
              background: percentage === 100 ? "var(--success-solid)" : "var(--accent-500)",
            }}
          />
        </div>
      )}

      <div className="checklist-items-list">
        {checklist.map((item) => (
          <div
            key={item.id}
            className={`checklist-item ${item.completed ? "checklist-item-completed" : ""}`}
          >
            <button
              type="button"
              className="checklist-checkbox-btn"
              onClick={() => onToggle(item.id)}
              aria-label={item.completed ? "Marcar pendiente" : "Marcar completado"}
            >
              {item.completed ? (
                <CheckSquareIcon size={17} className="text-success" />
              ) : (
                <SquareIcon size={17} />
              )}
            </button>

            {editingId === item.id ? (
              <div className="checklist-edit-row">
                <input
                  type="text"
                  className="input-field input-sm"
                  value={editingText}
                  onChange={(e) => setEditingText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSaveEdit(item.id)}
                  autoFocus
                />
                <button
                  type="button"
                  className="icon-btn icon-btn-sm"
                  onClick={() => handleSaveEdit(item.id)}
                >
                  <CheckIcon size={14} />
                </button>
              </div>
            ) : (
              <span
                className="checklist-item-text"
                onClick={() => onToggle(item.id)}
              >
                {item.title}
              </span>
            )}

            <div className="checklist-actions">
              {editingId !== item.id && (
                <button
                  type="button"
                  className="icon-btn icon-btn-sm"
                  title="Editar subtarea"
                  onClick={() => startEdit(item)}
                >
                  <PencilIcon size={13} />
                </button>
              )}
              <button
                type="button"
                className="icon-btn icon-btn-sm"
                title="Eliminar subtarea"
                onClick={() => onDelete(item.id)}
              >
                <XIcon size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleAddSubmit} className="checklist-add-form">
        <input
          type="text"
          className="input-field input-sm"
          placeholder="Agregar un elemento al checklist..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
        />
        <button
          type="submit"
          className="btn btn-secondary btn-sm"
          disabled={!newTitle.trim()}
        >
          <PlusIcon size={14} /> Agregar
        </button>
      </form>
    </div>
  );
}
