/* =========================================================
   FILE: src/components/layout/AppLayout.jsx
   PURPOSE: Estructura general del panel — combina el Sidebar y el
   Topbar alrededor del contenido de cada página, y controla el
   cajón lateral en pantallas móviles.
   ========================================================= */

import React, { useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AppLayout({
  currentView,
  onNavigate,
  counts,
  profile,
  search,
  onSearchChange,
  projects,
  onSelectProject,
  onOpenSystem,
  theme,
  onToggleTheme,
  notifications,
  unreadCount,
  onMarkNotificationRead,
  onDeleteNotification,
  onLogout,
  children,
}) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const handleNavigate = (key) => {
    onNavigate(key);
    setMobileSidebarOpen(false);
  };

  return (
    <div className="app-shell">
      <Sidebar
        currentView={currentView}
        onNavigate={handleNavigate}
        isOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
        counts={counts}
        profile={profile}
      />

      <div className="app-main">
        <Topbar
          profile={profile}
          search={search}
          onSearchChange={onSearchChange}
          projects={projects}
          onSelectProject={onSelectProject}
          onOpenSystem={onOpenSystem}
          theme={theme}
          onToggleTheme={onToggleTheme}
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkNotificationRead={onMarkNotificationRead}
          onDeleteNotification={onDeleteNotification}
          onOpenSidebar={() => setMobileSidebarOpen(true)}
          onNavigate={onNavigate}
          onLogout={onLogout}
        />

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
