/* =========================================================
   FILE: src/utils/constants.js
   PURPOSE: Configuración compartida de estados de proyecto y
   mapeo de categorías a iconos, usada por tarjetas y filtros.
   ========================================================= */

import {
  CodeIcon,
  DatabaseIcon,
  SmartphoneIcon,
  FileTextIcon,
  UserIcon,
  GridIcon,
  BriefcaseIcon,
} from "../components/icons/Icons";

// Logo oficial de LINced (usado en el sidebar, el login y la pestaña del navegador)
export const LOGO_URL =
  "https://res.cloudinary.com/diyfzo0by/image/upload/v1789443395/lincedlogo_cm1enc.png";

// Estados posibles de un proyecto y su estilo visual asociado
export const STATUS_CONFIG = {
  Terminado: { tone: "success", label: "Terminado" },
  "En Desarrollo": { tone: "info", label: "En desarrollo" },
  Planificación: { tone: "violet", label: "Planificación" },
  Pausado: { tone: "warning", label: "Pausado" },
  Archivado: { tone: "neutral", label: "Archivado" },
};

export const DEFAULT_STATUS = { tone: "neutral", label: "Sin estado" };

export const getStatusConfig = (state) => STATUS_CONFIG[state] || DEFAULT_STATUS;

export const PROJECT_STATES = Object.keys(STATUS_CONFIG);

// Categorías conocidas -> icono. Cualquier categoría nueva usa el icono por defecto.
const CATEGORY_ICON_ENTRIES = [
  [["web", "sistema web"], CodeIcon],
  [["móvil", "movil", "app"], SmartphoneIcon],
  [["ia", "datos", "data"], DatabaseIcon],
  [["académico", "academico", "educación", "educacion"], FileTextIcon],
  [["personal", "personales"], UserIcon],
  [["trabajo", "profesional", "negocio"], BriefcaseIcon],
];

export const getCategoryIcon = (categoryName = "") => {
  const normalized = categoryName.toLowerCase();
  for (const [keywords, Icon] of CATEGORY_ICON_ENTRIES) {
    if (keywords.some((k) => normalized.includes(k))) return Icon;
  }
  return GridIcon;
};

export const NAV_ITEMS = [
  { key: "home", label: "Inicio" },
  { key: "projects", label: "Mis Proyectos" },
  { key: "favorites", label: "Favoritos" },
  { key: "tasks", label: "Tareas" },
  { key: "calendar", label: "Calendario" },
  { key: "notes", label: "Notas" },
  { key: "documents", label: "Documentos" },
  { key: "trash", label: "Papelera" },
];

export const SECONDARY_NAV_ITEMS = [
  { key: "notifications", label: "Notificaciones" },
  { key: "profile", label: "Perfil" },
  { key: "settings", label: "Configuración" },
];

export const INSPIRATIONAL_QUOTES = [
  "Disciplina hoy, grandes resultados mañana.",
  "Un proyecto bien organizado siempre empieza con una idea clara.",
  "La constancia convierte proyectos pequeños en grandes sistemas.",
  "Cada línea de código es un paso más cerca del objetivo.",
  "Ordena tus ideas y el progreso llegará solo.",
];

export const getDailyQuote = () => {
  const dayIndex = new Date().getDate() % INSPIRATIONAL_QUOTES.length;
  return INSPIRATIONAL_QUOTES[dayIndex];
};

// ---------- Tareas ----------
export const TASK_STATUS_CONFIG = {
  Pendiente: { tone: "warning", label: "Pendiente" },
  "En Progreso": { tone: "info", label: "En progreso" },
  Completada: { tone: "success", label: "Completada" },
};

export const TASK_STATES = Object.keys(TASK_STATUS_CONFIG);

export const getTaskStatusConfig = (status) => TASK_STATUS_CONFIG[status] || TASK_STATUS_CONFIG.Pendiente;

export const MONTH_NAMES_ES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

export const WEEKDAY_NAMES_ES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

// ---------- Prioridades de Tareas ----------
export const TASK_PRIORITIES = {
  Baja: { tone: "neutral", label: "Baja" },
  Media: { tone: "info", label: "Media" },
  Alta: { tone: "warning", label: "Alta" },
  Urgente: { tone: "danger", label: "Urgente" },
};

export const TASK_PRIORITY_KEYS = Object.keys(TASK_PRIORITIES);

// ---------- Roles y Estados ----------
export const USER_ROLES = {
  SUPERADMIN: "superadmin",
  ADMIN: "admin",
  USER: "user",
};

export const USER_STATUS = {
  ACTIVE: "active",
  BLOCKED: "blocked",
  SUSPENDED: "suspended",
};

// ---------- Planes de Almacenamiento Iniciales (Editables desde Central) ----------
export const GB_IN_BYTES = 1024 * 1024 * 1024;
export const MB_IN_BYTES = 1024 * 1024;

export const DEFAULT_PLANS = {
  basic: {
    id: "basic",
    name: "BASIC",
    storageLimitBytes: 5 * GB_IN_BYTES, // 5 GB
    maxFileSizeBytes: 200 * MB_IN_BYTES, // 200 MB por archivo
    allowShare: true,
    allowEditorLink: true,
    active: true,
    description: "Espacio inicial para proyectos y documentos esenciales.",
  },
  wao: {
    id: "wao",
    name: "WAO",
    storageLimitBytes: 25 * GB_IN_BYTES, // 25 GB
    maxFileSizeBytes: 1024 * MB_IN_BYTES, // 1 GB por archivo
    allowShare: true,
    allowEditorLink: true,
    active: true,
    description: "Espacio avanzado para equipos y proyectos con alto volumen de recursos.",
  },
  full: {
    id: "full",
    name: "FULL",
    storageLimitBytes: 100 * GB_IN_BYTES, // 100 GB
    maxFileSizeBytes: 5 * GB_IN_BYTES, // 5 GB por archivo
    allowShare: true,
    allowEditorLink: true,
    active: true,
    description: "Capacidad máxima para almacenamiento masivo y alta demanda.",
  },
};

export const formatBytes = (bytes, decimals = 1) => {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  if (i < 0) return "0 B";
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};
