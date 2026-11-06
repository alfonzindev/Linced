/* =========================================================
   FILE: src/components/dashboard/BookmarksPanel.jsx
   PURPOSE: Panel de Marcadores Rápidos ubicado a un costado en el
   Inicio (Dashboard). Permite abrir sitios favoritos en ventanas
   de LINced y redirige a Configuración para administrarlos.
   ========================================================= */

import React, { useEffect, useState } from "react";
import { BookmarkIcon, ChevronRightIcon, SettingsIcon } from "../icons/Icons";
import { getStoredBookmarks, getDomain } from "../../utils/embedUtils";

export default function BookmarksPanel({ onOpenSystem, onNavigate }) {
  const [bookmarks, setBookmarks] = useState(getStoredBookmarks);

  useEffect(() => {
    const handleSync = () => {
      setBookmarks(getStoredBookmarks());
    };
    window.addEventListener("linced-bookmarks-changed", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("linced-bookmarks-changed", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  return (
    <div className="surface-card bookmarks-panel-card fade-in">
      <div className="section-heading" style={{ marginBottom: "0.85rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <BookmarkIcon size={17} />
          <h2 style={{ fontSize: "0.95rem" }}>Marcadores</h2>
        </div>
        <button
          type="button"
          className="link-accent"
          style={{ fontSize: "0.78rem" }}
          onClick={() => onNavigate("settings")}
          title="Gestionar marcadores en Configuración"
        >
          Configurar
        </button>
      </div>

      {bookmarks.length === 0 ? (
        <div className="bookmarks-panel-empty">
          <p className="bookmarks-panel-empty-title">Sin marcadores guardados</p>
          <p className="bookmarks-panel-empty-text">
            Personaliza tus accesos directos (YouTube, Spotify, etc.) desde Ajustes para abrirlos con un clic.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ width: "100%", marginTop: "0.4rem" }}
            onClick={() => onNavigate("settings")}
          >
            <SettingsIcon size={14} />
            <span>Configurar marcadores</span>
          </button>
        </div>
      ) : (
        <div className="bookmarks-panel-list">
          {bookmarks.map((bmk) => (
            <button
              key={bmk.id}
              type="button"
              className="bookmarks-panel-item"
              onClick={() => onOpenSystem?.(bmk.url, bmk.title)}
              title={`Abrir ${bmk.title} en ventana de LINced`}
            >
              <span className="bookmarks-panel-item-icon">{bmk.icon || "🌐"}</span>
              <div className="bookmarks-panel-item-info">
                <span className="bookmarks-panel-item-name">{bmk.title}</span>
                <span className="bookmarks-panel-item-domain">{getDomain(bmk.url)}</span>
              </div>
              <ChevronRightIcon size={14} className="bookmarks-panel-item-arrow" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
