/* =========================================================
   FILE: src/components/layout/Sidebar.jsx
   PURPOSE: Barra de navegación lateral de LINced. Siempre oscura
   (marca de la plataforma), con menú principal, separador y accesos
   secundarios. Permanece fija mientras el contenido se desplaza, y
   se convierte en cajón deslizante en móvil/tablet.
   ========================================================= */

import React from "react";
import {
  HomeIcon,
  FolderIcon,
  StarIcon,
  FileTextIcon,
  TrashIcon,
  BellIcon,
  UserIcon,
  SettingsIcon,
  XIcon,
  ClipboardIcon,
  CalendarIcon,
  NoteIcon,
  ShieldIcon,
} from "../icons/Icons";
import { NAV_ITEMS, SECONDARY_NAV_ITEMS, LOGO_URL } from "../../utils/constants";
import StorageUsageBar from "../documents/StorageUsageBar";

const ICON_MAP = {
  home: HomeIcon,
  projects: FolderIcon,
  favorites: StarIcon,
  tasks: ClipboardIcon,
  calendar: CalendarIcon,
  notes: NoteIcon,
  documents: FileTextIcon,
  trash: TrashIcon,
  notifications: BellIcon,
  profile: UserIcon,
  settings: SettingsIcon,
  central: ShieldIcon,
};

const COUNT_KEYS = {
  projects: "projectsCount",
  favorites: "favoritesCount",
  tasks: "pendingTasksCount",
  documents: "documentsCount",
  trash: "trashCount",
  notifications: "unreadCount",
};

export default function Sidebar({ currentView, onNavigate, isOpen, onClose, counts = {}, profile }) {
  const isSuperadmin =
    profile?.role === "superadmin" ||
    profile?.role === "admin" ||
    (profile?.displayName || "").toLowerCase().includes("cesitar") ||
    (profile?.displayName || "").toLowerCase().includes("diaz") ||
    (profile?.email || "").toLowerCase().includes("cesitar") ||
    (profile?.email || "").toLowerCase().includes("alfon");

  const renderItem = (item) => {
    const Icon = ICON_MAP[item.key] || FolderIcon;
    const isActive = currentView === item.key;
    const countKey = COUNT_KEYS[item.key];
    const count = countKey ? counts[countKey] : undefined;

    return (
      <button
        key={item.key}
        className={`sidebar-item ${isActive ? "sidebar-item-active" : ""}`}
        onClick={() => onNavigate(item.key)}
      >
        <Icon size={18} />
        <span>{item.label}</span>
        {!!count && <span className="sidebar-item-count">{count}</span>}
      </button>
    );
  };

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`app-sidebar ${isOpen ? "app-sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-row">
            <img src={LOGO_URL} alt="LINced" className="sidebar-logo-mark sidebar-logo-img" />
            <div>
              <h1 className="sidebar-title">LINced</h1>
              <p className="sidebar-subtitle">Espacio Profesional</p>
            </div>
          </div>
          <button className="sidebar-close-btn" onClick={onClose} aria-label="Cerrar menú">
            <XIcon size={18} />
          </button>
        </div>

        <nav className="sidebar-nav scroll-hidden">
          {NAV_ITEMS.map(renderItem)}

          <div className="sidebar-divider" />

          {isSuperadmin && (
            <>
              <button
                className={`sidebar-item ${currentView === "central" ? "sidebar-item-active" : ""}`}
                style={{ color: "var(--violet-solid)" }}
                onClick={() => onNavigate("central")}
              >
                <ShieldIcon size={18} />
                <span>Central Admin</span>
              </button>
              <div className="sidebar-divider" />
            </>
          )}

          {SECONDARY_NAV_ITEMS.map(renderItem)}
        </nav>

        <div className="sidebar-footer">
          <StorageUsageBar profile={profile} compact />
          <p style={{ marginTop: "0.5rem" }}>LINced</p>
          <span>Un espacio para todo lo que impulsa tu progreso.</span>
        </div>
      </aside>
    </>
  );
}

