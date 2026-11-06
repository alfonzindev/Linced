/* =========================================================
   FILE: src/pages/Tasks.jsx
   PURPOSE: Vista "Tareas" mejorada — búsqueda, filtros por estado,
   prioridad, sprint y proyecto; métricas de seguimiento y
   soporte para checklists, comentarios y documentos.
   ========================================================= */

import React, { useEffect, useMemo, useState } from "react";
import TaskCard from "../components/tasks/TaskCard";
import EmptyState from "../components/common/EmptyState";
import {
  PlusIcon,
  ClipboardIcon,
  SearchIcon,
} from "../components/icons/Icons";
import { TASK_STATES, TASK_PRIORITY_KEYS } from "../utils/constants";

export default function Tasks({
  tasks = [],
  projects = [],
  onCreateTask,
  onChanged,
  onDeleted,
  showAlert,
  focusTaskId,
  onConsumeFocus,
  onOpenSystem,
  currentUser,
  profile,
}) {
  const [statusFilter, setStatusFilter] = useState("Todos");
  const [priorityFilter, setPriorityFilter] = useState("Todas");
  const [projectFilter, setProjectFilter] = useState("Todos");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    if (focusTaskId) {
      setExpandedId(focusTaskId);
      setStatusFilter("Todos");
      setPriorityFilter("Todas");
      setProjectFilter("Todos");
      onConsumeFocus?.();
    }
  }, [focusTaskId, onConsumeFocus]);

  // Métricas
  const pendingCount = tasks.filter((t) => t.status === "Pendiente").length;
  const inProgressCount = tasks.filter((t) => t.status === "En Progreso").length;
  const completedCount = tasks.filter((t) => t.status === "Completada").length;
  const overdueCount = tasks.filter(
    (t) =>
      t.dueDate &&
      t.status !== "Completada" &&
      new Date(t.dueDate).getTime() < Date.now()
  ).length;

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      // Estado
      if (statusFilter !== "Todos" && t.status !== statusFilter) return false;
      // Prioridad
      if (priorityFilter !== "Todas" && (t.priority || "Media") !== priorityFilter)
        return false;
      // Proyecto
      if (projectFilter !== "Todos" && t.projectId !== projectFilter) return false;
      // Búsqueda
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchTitle = t.title?.toLowerCase().includes(query);
        const matchDesc = t.description?.toLowerCase().includes(query);
        const matchProj = t.projectName?.toLowerCase().includes(query);
        const matchSprint = t.sprint?.toLowerCase().includes(query);
        const matchRole = t.role?.toLowerCase().includes(query);
        if (!matchTitle && !matchDesc && !matchProj && !matchSprint && !matchRole) {
          return false;
        }
      }
      return true;
    });
  }, [tasks, statusFilter, priorityFilter, projectFilter, search]);

  return (
    <div className="tasks-page fade-in">
      <div className="page-header">
        <div>
          <h1>Tareas</h1>
          <p className="text-muted">
            Gestiona tus actividades, sprints, subtareas y entregables.
          </p>
        </div>
        <button className="btn btn-primary" onClick={onCreateTask}>
          <PlusIcon size={16} /> Nueva tarea
        </button>
      </div>

      {/* Tarjetas de Métricas Rápidas */}
      <div className="tasks-summary-bar">
        <div className="task-summary-chip">
          <span className="text-muted">Pendientes:</span>
          <strong className="text-warning">{pendingCount}</strong>
        </div>
        <div className="task-summary-chip">
          <span className="text-muted">En Progreso:</span>
          <strong className="text-info">{inProgressCount}</strong>
        </div>
        <div className="task-summary-chip">
          <span className="text-muted">Completadas:</span>
          <strong className="text-success">{completedCount}</strong>
        </div>
        {overdueCount > 0 && (
          <div className="task-summary-chip task-summary-chip-danger">
            <span className="text-danger">Vencidas:</span>
            <strong className="text-danger">{overdueCount}</strong>
          </div>
        )}
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <div className="tasks-filter-bar">
        <div className="topbar-search tasks-search">
          <SearchIcon size={15} />
          <input
            type="text"
            placeholder="Buscar por título, sprint, rol o proyecto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="tasks-filter-selects">
          <select
            className="field-input input-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="Todos">Todos los estados</option>
            {TASK_STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            className="field-input input-sm"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="Todas">Todas las prioridades</option>
            {TASK_PRIORITY_KEYS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {projects.length > 0 && (
            <select
              className="field-input input-sm"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
            >
              <option value="Todos">Todos los proyectos</option>
              {projects.map((proj) => (
                <option key={proj.id} value={proj.id}>
                  {proj.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardIcon}
          title="No hay tareas que coincidan"
          description={
            search || statusFilter !== "Todos" || priorityFilter !== "Todas"
              ? "Prueba modificando tus filtros o término de búsqueda."
              : "Crea una tarea para organizar tus sprints, checklist y archivos vinculados."
          }
        />
      ) : (
        <div className="tasks-list">
          {filtered.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              projects={projects}
              expanded={expandedId === task.id}
              highlighted={focusTaskId === task.id}
              onToggleExpand={() =>
                setExpandedId((prev) => (prev === task.id ? null : task.id))
              }
              onChanged={onChanged}
              onDeleted={onDeleted}
              showAlert={showAlert}
              onOpenSystem={onOpenSystem}
              currentUser={currentUser}
              profile={profile}
            />
          ))}
        </div>
      )}
    </div>
  );
}
