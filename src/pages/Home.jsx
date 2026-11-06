/* =========================================================
   FILE: src/pages/Home.jsx
   PURPOSE: Vista "Inicio" — resumen general del espacio de trabajo:
   saludo, fecha, estadísticas reales, proyectos recientes,
   categorías, actividad reciente, notificaciones y vista rápida.
   ========================================================= */

import React, { useMemo } from "react";
import StatsGrid from "../components/dashboard/StatsGrid";
import ProjectsGrid from "../components/dashboard/ProjectsGrid";
import CategoriesSection from "../components/dashboard/CategoriesSection";
import ActivityFeed from "../components/dashboard/ActivityFeed";
import NotificationsPanel from "../components/dashboard/NotificationsPanel";
import QuickAccessPanel from "../components/dashboard/QuickAccessPanel";
import BookmarksPanel from "../components/dashboard/BookmarksPanel";
import { PlusIcon, QuoteIcon } from "../components/icons/Icons";
import { formatLongDate } from "../utils/dateUtils";
import { getDailyQuote } from "../utils/constants";

export default function Home({
  profile,
  projects,
  trashCount,
  activity,
  notifications,
  onMarkNotificationRead,
  onDeleteNotification,
  onNavigate,
  onOpenProject,
  onToggleFavorite,
  onTrashProject,
  onCreateProject,
  onOpenSystem,
}) {
  const recentProjects = useMemo(
    () => [...projects].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 3),
    [projects]
  );

  const firstName = (profile?.displayName || "Profesional").split(" ")[0];
  const quote = getDailyQuote();

  const counts = {
    projectsCount: projects.length,
    favoritesCount: projects.filter((p) => p.favorite).length,
    documentsCount: projects.reduce((s, p) => s + (p.documents?.length || 0), 0),
    trashCount,
  };

  return (
    <div className="home-page fade-in">
      <div className="home-hero">
        <div>
          <h1 className="home-hero-title">Hola, {firstName}</h1>
          <p className="home-hero-subtitle">Aquí tienes un resumen de tu espacio de proyectos.</p>
          <p className="home-hero-date">{formatLongDate()}</p>
        </div>

        <div className="home-hero-quote">
          <QuoteIcon size={20} />
          <p>“{quote}”</p>
        </div>

        <button className="btn btn-primary home-hero-cta" onClick={onCreateProject}>
          <PlusIcon size={16} /> Nuevo Proyecto
        </button>
      </div>

      <StatsGrid projects={projects} trashCount={trashCount} onNavigate={onNavigate} />

      <div className="home-layout">
        <div className="home-main-column">
          <div className="section-heading">
            <h2>Proyectos recientes</h2>
            <button className="link-accent" onClick={() => onNavigate("projects")}>
              Ver todos
            </button>
          </div>

          <ProjectsGrid
            projects={recentProjects}
            onOpen={onOpenProject}
            onToggleFavorite={onToggleFavorite}
            onTrash={onTrashProject}
            onOpenSystem={onOpenSystem}
            emptyTitle="Aún no tienes proyectos"
            emptyDescription="Crea tu primer proyecto para verlo reflejado aquí."
          />

          <div className="home-lower-grid">
            <CategoriesSection projects={projects} onSelectCategory={() => onNavigate("projects")} />
            <ActivityFeed items={activity} />
          </div>
        </div>

        <div className="home-side-column">
          <BookmarksPanel onOpenSystem={onOpenSystem} onNavigate={onNavigate} />
          <NotificationsPanel
            items={notifications.slice(0, 4)}
            onMarkRead={onMarkNotificationRead}
            onDelete={onDeleteNotification}
            onViewAll={() => onNavigate("notifications")}
          />
          <QuickAccessPanel counts={counts} onNavigate={onNavigate} />
        </div>
      </div>
    </div>
  );
}
