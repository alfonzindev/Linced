/* =========================================================
   FILE: src/components/calendar/CalendarGrid.jsx
   PURPOSE: Cuadrícula mensual estilo Google Calendar. Cada celda
   muestra el número de día y un indicador si hay tareas con fecha
   límite ese día.
   ========================================================= */

import React from "react";
import { WEEKDAY_NAMES_ES } from "../../utils/constants";
import { toDateKey } from "../../utils/dateUtils";

export default function CalendarGrid({ year, month, tasksByDay, onSelectDay }) {
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = firstOfMonth.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = toDateKey(new Date());

  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="calendar-grid-wrap">
      <div className="calendar-weekday-row">
        {WEEKDAY_NAMES_ES.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div className="calendar-cells">
        {cells.map((day, idx) => {
          if (day === null) return <div key={`empty-${idx}`} className="calendar-cell calendar-cell-empty" />;
          const dateObj = new Date(year, month, day);
          const key = toDateKey(dateObj);
          const dayTasks = tasksByDay[key] || [];
          const isToday = key === todayKey;
          const hasOverdue = dayTasks.some((t) => t.status !== "Completada" && new Date(t.dueDate) < new Date());

          return (
            <button
              key={key}
              className={`calendar-cell ${isToday ? "calendar-cell-today" : ""} ${dayTasks.length ? "calendar-cell-has-tasks" : ""}`}
              onClick={() => onSelectDay(dateObj, dayTasks)}
            >
              <span className="calendar-cell-day">{day}</span>
              {dayTasks.length > 0 && (
                <span className={`calendar-cell-dot ${hasOverdue ? "calendar-cell-dot-danger" : ""}`}>
                  {dayTasks.length}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
