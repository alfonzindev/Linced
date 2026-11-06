/* =========================================================
   FILE: src/utils/dateUtils.js
   PURPOSE: Utilidades de fecha — tiempo relativo ("hace 2 h"),
   fecha larga en español y control de expiración de la papelera.
   ========================================================= */

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
export const TRASH_RETENTION_MS = DAY; // 24 horas en papelera

export const timeAgo = (isoDate) => {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Date.now() - date.getTime();

  if (diff < MINUTE) return "hace instantes";
  if (diff < HOUR) {
    const m = Math.floor(diff / MINUTE);
    return `hace ${m} min`;
  }
  if (diff < DAY) {
    const h = Math.floor(diff / HOUR);
    return `hace ${h} h`;
  }
  const d = Math.floor(diff / DAY);
  if (d === 1) return "hace 1 día";
  if (d < 7) return `hace ${d} días`;
  return date.toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" });
};

export const formatLongDate = (date = new Date()) =>
  date.toLocaleDateString("es-PE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export const isTrashExpired = (deletedAt) => {
  if (!deletedAt) return false;
  return Date.now() - new Date(deletedAt).getTime() >= TRASH_RETENTION_MS;
};

export const trashTimeLeft = (deletedAt) => {
  if (!deletedAt) return "";
  const remaining = TRASH_RETENTION_MS - (Date.now() - new Date(deletedAt).getTime());
  if (remaining <= 0) return "Eliminando...";
  const hours = Math.floor(remaining / HOUR);
  const minutes = Math.floor((remaining % HOUR) / MINUTE);
  if (hours <= 0) return `${minutes} min restantes`;
  return `${hours} h ${minutes} min restantes`;
};

// Clave de fecha local (YYYY-MM-DD) usada para agrupar tareas por día en el calendario
export const toDateKey = (date) => {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const formatDayLabel = (date) =>
  date.toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long" });
