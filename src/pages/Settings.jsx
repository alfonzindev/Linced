/* =========================================================
   FILE: src/pages/Settings.jsx
   PURPOSE: Configuración general — apariencia (tema claro/oscuro),
   gestor completo de marcadores rápidos y cierre de sesión.
   ========================================================= */

import React, { useEffect, useState } from "react";
import {
  SunIcon,
  MoonIcon,
  LogOutIcon,
  BookmarkIcon,
  PlusIcon,
  TrashIcon,
  ExternalLinkIcon,
  CodeIcon,
} from "../components/icons/Icons";
import {
  getStoredBookmarks,
  saveStoredBookmarks,
  getSafeUrl,
  getDomain,
  suggestBookmarkIcon,
} from "../utils/embedUtils";
import DeviceLinkingManager from "../components/settings/DeviceLinkingManager";

export default function Settings({ user, theme, onToggleTheme, onLogout, onOpenSystem }) {
  const [bookmarks, setBookmarks] = useState(getStoredBookmarks);
  const [bmkTitle, setBmkTitle] = useState("");
  const [bmkUrl, setBmkUrl] = useState("");
  const [bmkIcon, setBmkIcon] = useState("");
  const [feedback, setFeedback] = useState("");

  // Sincronizar si cambian los marcadores en otra vista
  useEffect(() => {
    const handleSync = () => setBookmarks(getStoredBookmarks());
    window.addEventListener("linced-bookmarks-changed", handleSync);
    return () => window.removeEventListener("linced-bookmarks-changed", handleSync);
  }, []);

  // Actualizar icono sugerido automáticamente cuando el usuario escribe la URL
  const handleUrlChange = (e) => {
    const val = e.target.value;
    setBmkUrl(val);
    if (!bmkIcon || bmkIcon === "🌐" || bmkIcon === suggestBookmarkIcon(bmkUrl)) {
      setBmkIcon(suggestBookmarkIcon(val));
    }
  };

  const handleAddBookmark = (e) => {
    e.preventDefault();
    if (!bmkUrl.trim()) return;

    const safe = getSafeUrl(bmkUrl);
    const domain = getDomain(safe);
    const title = bmkTitle.trim() || domain || "Marcador";
    const icon = bmkIcon || suggestBookmarkIcon(safe);

    const newBookmark = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 4),
      title,
      url: safe,
      icon,
      color: "#2563eb",
      createdAt: new Date().toISOString(),
    };

    const nextList = [...bookmarks, newBookmark];
    setBookmarks(nextList);
    saveStoredBookmarks(nextList);

    setBmkTitle("");
    setBmkUrl("");
    setBmkIcon("");
    setFeedback("¡Marcador agregado con éxito!");
    setTimeout(() => setFeedback(""), 3000);
  };

  const handleDeleteBookmark = (id) => {
    const nextList = bookmarks.filter((b) => b.id !== id);
    setBookmarks(nextList);
    saveStoredBookmarks(nextList);
  };

  const quickIcons = ["🌐", "▶️", "🎵", "🎬", "✨", "🤖", "🐙", "💬", "👾", "🔍", "🎓", "🎨", "📄"];

  return (
    <div className="settings-page fade-in">
      <div className="page-header">
        <div>
          <h1>Configuración</h1>
          <p className="text-muted">Preferencias generales de tu cuenta y marcadores de trabajo.</p>
        </div>
      </div>

      {/* Tarjeta de Marcadores y Accesos Rápidos */}
      <div className="surface-card settings-card bookmarks-settings-card">
        <div className="settings-row" style={{ alignItems: "flex-start" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <BookmarkIcon size={20} />
              <h3 style={{ margin: 0 }}>Marcadores y Accesos Rápidos</h3>
            </div>
            <p className="text-muted" style={{ marginTop: "0.35rem" }}>
              Agrega tus plataformas, herramientas o redes (YouTube, Spotify, SENATI Blackboard, etc.) para abrirlas en el Inicio y en el gestor multi-ventana de LINced.
            </p>
          </div>
        </div>

        {/* Formulario para añadir marcador */}
        <form className="bookmarks-add-form" onSubmit={handleAddBookmark}>
          <div className="bookmarks-form-row">
            <div className="bookmarks-field" style={{ flex: "1 1 200px" }}>
              <label className="field-label">Nombre del marcador</label>
              <input
                type="text"
                className="field-input"
                placeholder="Ej. YouTube, Spotify, Mi Sistema..."
                value={bmkTitle}
                onChange={(e) => setBmkTitle(e.target.value)}
              />
            </div>

            <div className="bookmarks-field" style={{ flex: "2 1 280px" }}>
              <label className="field-label">URL o dominio del sitio</label>
              <input
                type="text"
                className="field-input"
                placeholder="youtube.com o https://..."
                value={bmkUrl}
                onChange={handleUrlChange}
                required
              />
            </div>

            <div className="bookmarks-field" style={{ width: "95px" }}>
              <label className="field-label">Icono</label>
              <input
                type="text"
                className="field-input"
                style={{ textAlign: "center", fontSize: "1.1rem" }}
                value={bmkIcon || suggestBookmarkIcon(bmkUrl)}
                onChange={(e) => setBmkIcon(e.target.value)}
                maxLength={4}
              />
            </div>

            <div style={{ alignSelf: "flex-end" }}>
              <button type="submit" className="btn btn-primary" style={{ height: "38px" }}>
                <PlusIcon size={16} />
                <span>Agregar marcador</span>
              </button>
            </div>
          </div>

          {/* Opciones rápidas de icono */}
          <div className="bookmarks-quick-icons">
            <span className="text-muted" style={{ fontSize: "0.76rem" }}>Sugerencias de icono:</span>
            {quickIcons.map((ic) => (
              <button
                key={ic}
                type="button"
                className={`bookmark-icon-pill ${bmkIcon === ic ? "is-selected" : ""}`}
                onClick={() => setBmkIcon(ic)}
              >
                {ic}
              </button>
            ))}
          </div>

          {feedback && <div className="bookmarks-feedback-msg">{feedback}</div>}
        </form>

        {/* Lista de marcadores existentes */}
        <div className="bookmarks-list-section">
          <h4 className="bookmarks-list-title">
            Tus marcadores guardados ({bookmarks.length})
          </h4>

          {bookmarks.length === 0 ? (
            <div className="bookmarks-empty-box">
              <BookmarkIcon size={28} />
              <p>No tienes ningún marcador guardado todavía.</p>
              <span>Escribe la URL y el nombre en el formulario de arriba para crear tus propios accesos directos desde cero.</span>
            </div>
          ) : (
            <div className="bookmarks-grid">
              {bookmarks.map((b) => (
                <div key={b.id} className="bookmark-card-item">
                  <div className="bookmark-card-main">
                    <span className="bookmark-card-emoji">{b.icon || "🌐"}</span>
                    <div className="bookmark-card-texts">
                      <strong className="bookmark-card-name">{b.title}</strong>
                      <span className="bookmark-card-domain">{getDomain(b.url)}</span>
                    </div>
                  </div>

                  <div className="bookmark-card-actions">
                    {onOpenSystem && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onOpenSystem(b.url, b.title)}
                        title="Abrir en ventana de LINced"
                      >
                        <CodeIcon size={14} />
                        <span>Abrir</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => window.open(getSafeUrl(b.url), "_blank", "noopener,noreferrer")}
                      title="Abrir en nueva pestaña"
                    >
                      <ExternalLinkIcon size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn text-danger"
                      onClick={() => handleDeleteBookmark(b.id)}
                      title="Eliminar marcador"
                    >
                      <TrashIcon size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Vinculación de Dispositivos LINced Desktop */}
      <DeviceLinkingManager user={user} />

      {/* Tarjeta de Apariencia */}
      <div className="surface-card settings-card">
        <div className="settings-row">
          <div>
            <h3>Apariencia</h3>
            <p className="text-muted">Elige entre modo claro y modo oscuro para tu espacio de trabajo.</p>
          </div>
          <button className="btn btn-secondary" onClick={onToggleTheme}>
            {theme === "dark" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
            {theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
          </button>
        </div>
      </div>

      {/* Tarjeta de Sesión */}
      <div className="surface-card settings-card">
        <div className="settings-row">
          <div>
            <h3>Sesión</h3>
            <p className="text-muted">Cierra tu sesión actual en este dispositivo.</p>
          </div>
          <button className="btn btn-danger" onClick={onLogout}>
            <LogOutIcon size={16} /> Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}

