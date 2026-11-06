/* =========================================================
   FILE: src/components/layout/Topbar.jsx
   PURPOSE: Barra superior con buscador global moderno (atajo Ctrl+K),
   resultados categorizados en tiempo real (Proyectos, Tecnologías,
   Categorías), navegación por teclado (flechas + Enter + Escape),
   cambio de tema (Dark/Light), notificaciones y perfil de usuario.
   ========================================================= */

import React, { useEffect, useMemo, useRef, useState } from "react";
import Avatar from "../common/Avatar";
import NotificationsPanel from "../dashboard/NotificationsPanel";
import {
  SearchIcon,
  SunIcon,
  MoonIcon,
  BellIcon,
  ChevronDownIcon,
  MenuIcon,
  UserIcon,
  SettingsIcon,
  LogOutIcon,
  FolderIcon,
  CodeIcon,
  LayersIcon,
  ExternalLinkIcon,
  XIcon,
} from "../icons/Icons";

export default function Topbar({
  profile,
  search = "",
  onSearchChange,
  projects = [],
  onSelectProject,
  onOpenSystem,
  theme,
  onToggleTheme,
  notifications = [],
  unreadCount = 0,
  onMarkNotificationRead,
  onDeleteNotification,
  onOpenSidebar,
  onNavigate,
  onLogout,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);

  const searchInputRef = useRef(null);
  const searchWrapRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // Atajo global Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeydown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setDropdownOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  }, []);

  // Cierre de desplegables al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const term = (search || "").trim().toLowerCase();

  // Filtrado categorizado con datos reales
  const categorizedResults = useMemo(() => {
    if (!term) {
      return { projects: [], technologies: [], categories: [], total: 0 };
    }

    const matchedProjects = (projects || [])
      .filter((p) => {
        const name = p.name?.toLowerCase() || "";
        const desc = p.description?.toLowerCase() || "";
        const cat = p.category?.toLowerCase() || "";
        const sub = p.subtopic?.toLowerCase() || "";
        const techs = (p.technologies || []).map((t) => t.toLowerCase()).join(" ");
        return (
          name.includes(term) ||
          desc.includes(term) ||
          cat.includes(term) ||
          sub.includes(term) ||
          techs.includes(term)
        );
      })
      .slice(0, 5);

    const allTechs = Array.from(
      new Set(
        (projects || [])
          .flatMap((p) => p.technologies || [])
          .filter(Boolean)
      )
    );
    const matchedTechs = allTechs
      .filter((t) => t.toLowerCase().includes(term))
      .slice(0, 4);

    const allCats = Array.from(
      new Set(
        (projects || [])
          .map((p) => p.category)
          .filter(Boolean)
      )
    );
    const matchedCats = allCats
      .filter((c) => c.toLowerCase().includes(term))
      .slice(0, 4);

    return {
      projects: matchedProjects,
      technologies: matchedTechs,
      categories: matchedCats,
      total: matchedProjects.length + matchedTechs.length + matchedCats.length,
    };
  }, [projects, term]);

  // Lista aplanada para navegación secuencial con el teclado (flechas Arriba/Abajo)
  const flatItems = useMemo(() => {
    const items = [];
    categorizedResults.projects.forEach((item) => items.push({ type: "project", data: item }));
    categorizedResults.technologies.forEach((item) => items.push({ type: "technology", data: item }));
    categorizedResults.categories.forEach((item) => items.push({ type: "category", data: item }));
    return items;
  }, [categorizedResults]);

  const handleSelectItem = (flatItem) => {
    if (!flatItem) return;
    if (flatItem.type === "project") {
      onSelectProject?.(flatItem.data);
    } else if (flatItem.type === "technology") {
      onSearchChange?.(flatItem.data);
    } else if (flatItem.type === "category") {
      onSearchChange?.(flatItem.data);
    }
    setDropdownOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!dropdownOpen) {
        setDropdownOpen(true);
      }
      setFocusedIndex((prev) => (prev + 1 < flatItems.length ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : flatItems.length - 1));
    } else if (e.key === "Enter") {
      if (dropdownOpen && flatItems.length > 0) {
        e.preventDefault();
        const target = focusedIndex >= 0 ? flatItems[focusedIndex] : flatItems[0];
        handleSelectItem(target);
      }
    } else if (e.key === "Escape") {
      setDropdownOpen(false);
      searchInputRef.current?.blur();
    }
  };

  const handleClearSearch = (e) => {
    e.stopPropagation();
    onSearchChange("");
    setDropdownOpen(false);
    searchInputRef.current?.focus();
  };

  return (
    <header className="app-topbar">
      <button className="mobile-menu-btn" onClick={onOpenSidebar} aria-label="Abrir menú">
        <MenuIcon size={20} />
      </button>

      {/* Buscador principal rediseñado */}
      <div className={`topbar-search-wrapper ${dropdownOpen ? "is-open" : ""}`} ref={searchWrapRef}>
        <div className="topbar-search">
          <div className="topbar-search-icon">
            <SearchIcon size={16} />
          </div>
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Buscar proyectos, tecnologías o categorías..."
            value={search}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setDropdownOpen(true);
              setFocusedIndex(-1);
            }}
            onFocus={() => {
              if (term) setDropdownOpen(true);
            }}
            onKeyDown={handleKeyDown}
            aria-label="Buscar proyectos, tecnologías o categorías"
            spellCheck={false}
          />
          {search ? (
            <button
              type="button"
              className="topbar-search-clear"
              onClick={handleClearSearch}
              title="Borrar búsqueda"
              aria-label="Borrar búsqueda"
            >
              <XIcon size={14} />
            </button>
          ) : (
            <kbd className="topbar-search-kbd">Ctrl K</kbd>
          )}
        </div>

        {/* Dropdown de resultados categorizados en tiempo real */}
        {dropdownOpen && term.length > 0 && (
          <div className="topbar-search-dropdown fade-in" role="listbox">
            {categorizedResults.total === 0 ? (
              <div className="topbar-search-empty">
                <SearchIcon size={20} />
                <span>No se encontraron resultados para "<strong>{search}</strong>"</span>
              </div>
            ) : (
              <div className="topbar-search-results">
                {/* Categoría: PROYECTOS */}
                {categorizedResults.projects.length > 0 && (
                  <div className="search-group">
                    <div className="search-group-title">
                      <span>PROYECTOS</span>
                      <span className="search-group-count">{categorizedResults.projects.length}</span>
                    </div>
                    {categorizedResults.projects.map((proj) => {
                      const itemIndex = flatItems.findIndex(
                        (fi) => fi.type === "project" && fi.data.id === proj.id
                      );
                      const isHighlighted = itemIndex === focusedIndex;
                      const mainUrl = proj.links?.[0]?.url;

                      return (
                        <div
                          key={`proj-${proj.id}`}
                          className={`search-result-item search-item-project ${
                            isHighlighted ? "is-highlighted" : ""
                          }`}
                          onClick={() => handleSelectItem({ type: "project", data: proj })}
                          onMouseEnter={() => setFocusedIndex(itemIndex)}
                          role="option"
                          aria-selected={isHighlighted}
                        >
                          <div className="search-result-icon project-icon">
                            <FolderIcon size={15} />
                          </div>
                          <div className="search-result-content">
                            <span className="search-result-name">{proj.name}</span>
                            {proj.category && (
                              <span className="search-result-sub">{proj.category}</span>
                            )}
                          </div>
                          {mainUrl && onOpenSystem && (
                            <button
                              type="button"
                              className="search-result-open-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenSystem(mainUrl, proj.name);
                                setDropdownOpen(false);
                              }}
                              title={`Abrir sistema de ${proj.name} en LINced`}
                            >
                              <ExternalLinkIcon size={13} />
                              <span>Abrir</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Categoría: TECNOLOGÍAS */}
                {categorizedResults.technologies.length > 0 && (
                  <div className="search-group">
                    <div className="search-group-title">
                      <span>TECNOLOGÍAS</span>
                      <span className="search-group-count">
                        {categorizedResults.technologies.length}
                      </span>
                    </div>
                    {categorizedResults.technologies.map((tech) => {
                      const itemIndex = flatItems.findIndex(
                        (fi) => fi.type === "technology" && fi.data === tech
                      );
                      const isHighlighted = itemIndex === focusedIndex;

                      return (
                        <div
                          key={`tech-${tech}`}
                          className={`search-result-item ${isHighlighted ? "is-highlighted" : ""}`}
                          onClick={() => handleSelectItem({ type: "technology", data: tech })}
                          onMouseEnter={() => setFocusedIndex(itemIndex)}
                          role="option"
                          aria-selected={isHighlighted}
                        >
                          <div className="search-result-icon tech-icon">
                            <CodeIcon size={14} />
                          </div>
                          <div className="search-result-content">
                            <span className="search-result-name">{tech}</span>
                          </div>
                          <span className="search-result-hint">Filtrar por tecnología</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Categoría: CATEGORÍAS */}
                {categorizedResults.categories.length > 0 && (
                  <div className="search-group">
                    <div className="search-group-title">
                      <span>CATEGORÍAS</span>
                      <span className="search-group-count">
                        {categorizedResults.categories.length}
                      </span>
                    </div>
                    {categorizedResults.categories.map((cat) => {
                      const itemIndex = flatItems.findIndex(
                        (fi) => fi.type === "category" && fi.data === cat
                      );
                      const isHighlighted = itemIndex === focusedIndex;

                      return (
                        <div
                          key={`cat-${cat}`}
                          className={`search-result-item ${isHighlighted ? "is-highlighted" : ""}`}
                          onClick={() => handleSelectItem({ type: "category", data: cat })}
                          onMouseEnter={() => setFocusedIndex(itemIndex)}
                          role="option"
                          aria-selected={isHighlighted}
                        >
                          <div className="search-result-icon category-icon">
                            <LayersIcon size={14} />
                          </div>
                          <div className="search-result-content">
                            <span className="search-result-name">{cat}</span>
                          </div>
                          <span className="search-result-hint">Filtrar por categoría</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="topbar-actions">
        {/* Interruptor de tema Dark/Light */}
        <button className="theme-toggle" onClick={onToggleTheme} aria-label="Cambiar tema">
          <span className={`theme-toggle-track ${theme === "dark" ? "theme-toggle-dark" : ""}`}>
            <span className="theme-toggle-thumb">
              {theme === "dark" ? <MoonIcon size={12} /> : <SunIcon size={12} />}
            </span>
          </span>
        </button>

        {/* Notificaciones */}
        <div className="topbar-popover-wrap" ref={notifRef}>
          <button
            className="icon-btn topbar-bell"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notificaciones"
          >
            <BellIcon size={18} />
            {unreadCount > 0 && <span className="topbar-bell-dot" />}
          </button>
          {notifOpen && (
            <div className="topbar-popover fade-in">
              <NotificationsPanel
                items={notifications.slice(0, 5)}
                onMarkRead={onMarkNotificationRead}
                onDelete={onDeleteNotification}
                compact
                onViewAll={() => {
                  onNavigate("notifications");
                  setNotifOpen(false);
                }}
              />
            </div>
          )}
        </div>

        {/* Perfil de usuario */}
        <div className="topbar-popover-wrap" ref={profileRef}>
          <button className="topbar-profile-btn" onClick={() => setProfileOpen((v) => !v)}>
            <Avatar name={profile?.displayName} photoURL={profile?.photoURL} size={34} />
            <span className="topbar-profile-info">
              <strong>{profile?.displayName || "Usuario"}</strong>
              <small>Cuenta Personal</small>
            </span>
            <ChevronDownIcon size={15} />
          </button>

          {profileOpen && (
            <div className="topbar-popover topbar-profile-menu fade-in">
              <button
                onClick={() => {
                  onNavigate("profile");
                  setProfileOpen(false);
                }}
              >
                <UserIcon size={15} /> Perfil
              </button>
              <button
                onClick={() => {
                  onNavigate("settings");
                  setProfileOpen(false);
                }}
              >
                <SettingsIcon size={15} /> Configuración
              </button>
              <div className="topbar-profile-menu-divider" />
              <button className="dropdown-danger" onClick={onLogout}>
                <LogOutIcon size={15} /> Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
