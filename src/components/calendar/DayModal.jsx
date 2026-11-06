/* =========================================================
   FILE: src/components/calendar/DayModal.jsx
   PURPOSE: Ventana dinámica que aparece al hacer clic en un día del
   calendario, mostrando las tareas con fecha límite ese día. Al dar
   clic en una tarea, redirige a su vista dentro de "Tareas".
   ========================================================= */

import React from "react";
import Badge from "../common/Badge";
import { getTaskStatusConfig } from "../../utils/constants";
import { formatDayLabel } from "../../utils/dateUtils";
import { XIcon, ClipboardIcon, ClockIcon, ChevronRightIcon } from "../icons/Icons";

export default function DayModal({ date, tasks, onClose, onSelectTask }) {
  if (!date) return null;

  return (
    <div className="modal-overlay fade-in" onClick={onClose}>
      <div className="modal-card day-modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <XIcon size={16} />
        </button>

        <p className="day-modal-date">{formatDayLabel(date)}</p>
        <h3 className="modal-title" style={{ marginBottom: "0.9rem" }}>
          {tasks.length === 0 ? "Sin tareas para este día" : `${tasks.length} ${tasks.length === 1 ? "tarea" : "tareas"}`}
        </h3>

        {tasks.length === 0 ? (
          <p className="text-muted" style={{ fontSize: "0.85rem" }}>
            No hay tareas ni citas programadas para esta fecha.
          </p>
        ) : (
          <div className="day-modal-list">
            {tasks.map((task) => {
              const statusConfig = getTaskStatusConfig(task.status);
              const isOverdue = task.status !== "Completada" && new Date(task.dueDate) < new Date();
              return (
                <button key={task.id} className="day-modal-item" onClick={() => onSelectTask(task)}>
                  <span className="day-modal-item-icon">
                    <ClipboardIcon size={15} />
                  </span>
                  <span className="day-modal-item-body">
                    <strong>{task.title}</strong>
                    <span className="day-modal-item-time">
                      <ClockIcon size={11} />
                      {new Date(task.dueDate).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </span>
                  <Badge tone={isOverdue ? "danger" : statusConfig.tone}>{isOverdue ? "Vencida" : statusConfig.label}</Badge>
                  <ChevronRightIcon size={15} />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
