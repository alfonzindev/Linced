/* =========================================================
   FILE: src/pages/Calendar.jsx
   PURPOSE: Vista "Calendario" tipo Google Calendar — agrupa las
   tareas por fecha límite; al hacer clic en un día se abre una
   ventana dinámica con las tareas de ese día, y al elegir una,
   te lleva directo a ella en "Tareas".
   ========================================================= */

import React, { useMemo, useState } from "react";
import CalendarGrid from "../components/calendar/CalendarGrid";
import DayModal from "../components/calendar/DayModal";
import { ChevronLeftIcon, ChevronRightIcon } from "../components/icons/Icons";
import { MONTH_NAMES_ES } from "../utils/constants";
import { toDateKey } from "../utils/dateUtils";

export default function Calendar({ tasks, onSelectTask }) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedDayTasks, setSelectedDayTasks] = useState([]);

  const tasksByDay = useMemo(() => {
    const map = {};
    tasks.forEach((task) => {
      if (!task.dueDate) return;
      const key = toDateKey(task.dueDate);
      if (!map[key]) map[key] = [];
      map[key].push(task);
    });
    Object.values(map).forEach((list) => list.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)));
    return map;
  }, [tasks]);

  const goToday = () => {
    setYear(today.getFullYear());
    setMonth(today.getMonth());
  };

  const goPrev = () => {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); } else { setMonth((m) => m - 1); }
  };

  const goNext = () => {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); } else { setMonth((m) => m + 1); }
  };

  return (
    <div className="calendar-page fade-in">
      <div className="page-header">
        <div>
          <h1>Calendario</h1>
          <p className="text-muted">Tus tareas y fechas límite organizadas por día.</p>
        </div>
      </div>

      <div className="surface-card calendar-card">
        <div className="calendar-nav">
          <div className="calendar-nav-title">
            {MONTH_NAMES_ES[month]} {year}
          </div>
          <div className="calendar-nav-actions">
            <button className="icon-btn" onClick={goPrev} aria-label="Mes anterior">
              <ChevronLeftIcon size={16} />
            </button>
            <button className="btn btn-secondary btn-sm" onClick={goToday}>
              Hoy
            </button>
            <button className="icon-btn" onClick={goNext} aria-label="Mes siguiente">
              <ChevronRightIcon size={16} />
            </button>
          </div>
        </div>

        <CalendarGrid
          year={year}
          month={month}
          tasksByDay={tasksByDay}
          onSelectDay={(date, dayTasks) => {
            setSelectedDay(date);
            setSelectedDayTasks(dayTasks);
          }}
        />
      </div>

      <DayModal
        date={selectedDay}
        tasks={selectedDayTasks}
        onClose={() => setSelectedDay(null)}
        onSelectTask={(task) => {
          setSelectedDay(null);
          onSelectTask(task);
        }}
      />
    </div>
  );
}
