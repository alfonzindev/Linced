/* =========================================================
   FILE: src/components/common/SystemViewerModal.jsx
   PURPOSE: Gestor multi-ventana de sistemas (hasta 3 simultáneas)
   deslizables/arrastrables con modo ventana completa sin recarga,
   desbloqueo de sitios restringidos y dock de marcadores rápidos
   (YouTube, Spotify, ChatGPT, Netflix, Disney+, etc.).
   ========================================================= */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CodeIcon,
  ExternalLinkIcon,
  XIcon,
  MaximizeIcon,
  MinimizeIcon,
  MinusIcon,
  BookmarkIcon,
  InfoIcon,
} from "../icons/Icons";
import {
  toEmbedUrl,
  getSafeUrl,
  getDomain,
  isStrictFramingSite,
  getStoredBookmarks,
  saveStoredBookmarks,
  suggestBookmarkIcon,
  getProxyUrl,
} from "../../utils/embedUtils";
import BrowserToolbar from "../browser/BrowserToolbar";
import {
  isTauriDesktop,
  createDesktopBrowser,
  updateDesktopBrowserBounds,
  navigateDesktopBrowser,
  desktopBrowserBack,
  desktopBrowserForward,
  desktopBrowserReload,
  setDesktopBrowserVisible,
  closeDesktopBrowser,
  openExternalUrl,
  normalizeBrowserUrl,
} from "../../services/desktopBrowserService";

// Componente para una ventana individual
function SystemWindowItem({
  win,
  isActive,
  isDraggingThis,
  isResizingThis,
  onFocus,
  onToggleFullscreen,
  onMinimize,
  onClose,
  onStartDrag,
  onStartResize,
}) {
  const isDesktop = useMemo(() => isTauriDesktop(), []);
  const safeUrl = useMemo(() => getSafeUrl(win.url), [win.url]);
  const domain = useMemo(() => getDomain(safeUrl), [safeUrl]);
  const isRestricted = useMemo(() => isStrictFramingSite(safeUrl), [safeUrl]);
  const isYouTube = useMemo(() => domain.includes("youtube.com") || domain.includes("youtu.be"), [domain]);

  const [viewMode, setViewMode] = useState(isRestricted ? "portal" : "iframe");
  const [currentUrl, setCurrentUrl] = useState(() => (isDesktop ? normalizeBrowserUrl(win.url) : toEmbedUrl(win.url)));
  const [ytQuery, setYtQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [wvStatus, setWvStatus] = useState("loading"); // "loading" | "ready" | "error"
  const viewportRef = useRef(null);

  // Si cambia la URL original de la ventana
  useEffect(() => {
    setCurrentUrl(isDesktop ? normalizeBrowserUrl(win.url) : toEmbedUrl(win.url));
    setViewMode(isStrictFramingSite(win.url) ? "portal" : "iframe");
    setLoading(true);
    if (isDesktop && win.url) {
      navigateDesktopBrowser({ id: win.id, url: normalizeBrowserUrl(win.url) }).catch(() => {});
    }
  }, [win.url, isDesktop, win.id]);

  // Actualizar coordenadas y dimensiones del WebView2 nativo
  const updateBounds = useCallback(() => {
    if (!isDesktop || !viewportRef.current || win.isMinimized) return;
    const rect = viewportRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      updateDesktopBrowserBounds({
        id: win.id,
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height,
      }).catch(() => {});
    }
  }, [isDesktop, win.id, win.isMinimized]);

  // Inicialización del WebView2 nativo con gestión limpia de estado (loading -> ready / error)
  const initDesktopBrowser = useCallback(() => {
    if (!isDesktop || !viewportRef.current) return;
    setWvStatus("loading");
    const rect = viewportRef.current.getBoundingClientRect();
    createDesktopBrowser({
      id: win.id,
      url: currentUrl || safeUrl,
      x: rect.left || win.x,
      y: rect.top || win.y + 86,
      width: rect.width || win.width - 2,
      height: rect.height || win.height - 88,
    })
      .then(() => {
        setWvStatus("ready");
      })
      .catch((err) => {
        console.warn("[DesktopBrowser] Error creando webview:", err);
        setWvStatus("error");
      });
  }, [isDesktop, win.id, currentUrl, safeUrl, win.x, win.y, win.width, win.height]);

  // Ciclo de vida: inicialización al montar y destrucción limpia al desmontar
  useEffect(() => {
    if (!isDesktop) return;
    let mounted = true;

    const timer = setTimeout(() => {
      if (!mounted) return;
      initDesktopBrowser();
    }, 50);

    return () => {
      mounted = false;
      clearTimeout(timer);
      closeDesktopBrowser({ id: win.id }).catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDesktop, win.id]);

  // Actualizar bounds en cambios de ventana activa o pantalla completa
  useEffect(() => {
    if (!isDesktop || win.isMinimized) return;
    const timer = setTimeout(() => {
      updateBounds();
    }, 40);
    return () => clearTimeout(timer);
  }, [isDesktop, isActive, win.isFullscreen, win.isMinimized, updateBounds]);

  // Control de visibilidad al minimizar o restaurar
  useEffect(() => {
    if (!isDesktop) return;
    setDesktopBrowserVisible({ id: win.id, visible: !win.isMinimized }).catch(() => {});
    if (!win.isMinimized) {
      setTimeout(updateBounds, 40);
    }
  }, [isDesktop, win.id, win.isMinimized, updateBounds]);

  // Sincronización en cambios de geometría de ventana (bypasseada durante arrastre/redimensión activa)
  useEffect(() => {
    if (!isDesktop || isDraggingThis || isResizingThis) return;
    updateBounds();
  }, [isDesktop, updateBounds, win.x, win.y, win.width, win.height, win.isFullscreen, isDraggingThis, isResizingThis]);

  // Observador de resize del contenedor y de la pantalla
  useEffect(() => {
    if (!isDesktop || !viewportRef.current) return;
    const ro = new ResizeObserver(() => updateBounds());
    ro.observe(viewportRef.current);
    window.addEventListener("resize", updateBounds);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateBounds);
    };
  }, [isDesktop, updateBounds]);

  // URL final del iframe (solo para modo web)
  const iframeSrc = useMemo(() => {
    if (viewMode === "proxy") return getProxyUrl(safeUrl);
    return currentUrl;
  }, [viewMode, safeUrl, currentUrl]);

  // Temporizador de seguridad para disolver el loader en web
  useEffect(() => {
    if (loading && viewMode !== "portal") {
      const timer = setTimeout(() => setLoading(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [loading, viewMode]);

  const handleOpenPopup = () => {
    window.open(safeUrl, `win_${win.id}`, "popup=1,width=1240,height=820,menubar=no,toolbar=no,location=yes,status=no");
  };

  const handleOpenTab = useCallback(() => {
    openExternalUrl(currentUrl || safeUrl);
  }, [currentUrl, safeUrl]);

  const handleNavigate = useCallback((newUrl) => {
    const target = normalizeBrowserUrl(newUrl);
    setCurrentUrl(target);
    if (isDesktop) {
      navigateDesktopBrowser({ id: win.id, url: target }).catch(console.error);
    }
  }, [isDesktop, win.id]);

  const handleBack = useCallback(() => {
    if (isDesktop) desktopBrowserBack({ id: win.id }).catch(console.error);
  }, [isDesktop, win.id]);

  const handleForward = useCallback(() => {
    if (isDesktop) desktopBrowserForward({ id: win.id }).catch(console.error);
  }, [isDesktop, win.id]);

  const handleReload = useCallback(() => {
    if (isDesktop) desktopBrowserReload({ id: win.id }).catch(console.error);
  }, [isDesktop, win.id]);

  const handleYtSubmit = (e) => {
    e.preventDefault();
    if (!ytQuery.trim()) return;
    const nextUrl = toEmbedUrl(ytQuery.trim());
    setCurrentUrl(nextUrl);
    setLoading(true);
  };

  const isInteracting = isDraggingThis || isResizingThis;

  return (
    <div
      id={`system-window-${win.id}`}
      className={`system-window-card ${win.isFullscreen ? "is-fullscreen" : ""} ${isActive ? "is-active-window" : ""}`}
      style={
        win.isFullscreen
          ? { zIndex: 1000 }
          : {
              left: `${win.x}px`,
              top: `${win.y}px`,
              width: `${win.width}px`,
              height: `${win.height}px`,
              zIndex: win.zIndex,
            }
      }
      onMouseDown={onFocus}
    >
      <header
        className={`system-window-header ${win.isFullscreen ? "is-fullscreen" : ""}`}
        onPointerDown={(e) => {
          if (e.target?.closest?.("button, input, a, .system-viewer-actions, .browser-toolbar, .icon-btn")) return;
          onStartDrag(win.id, e);
        }}
        onMouseDown={(e) => {
          if (e.target?.closest?.("button, input, a, .system-viewer-actions, .browser-toolbar, .icon-btn")) return;
          onStartDrag(win.id, e);
        }}
        onTouchStart={(e) => {
          if (e.target?.closest?.("button, input, a, .system-viewer-actions, .browser-toolbar, .icon-btn")) return;
          onStartDrag(win.id, e);
        }}
        onDoubleClick={onToggleFullscreen}
        title="Arrastra para deslizar por la pantalla (Doble clic para pantalla completa)"
      >
        <div className="system-viewer-header-left">
          <div className="system-viewer-icon">
            <CodeIcon size={16} />
          </div>
          <div className="system-viewer-info">
            <h3 className="system-viewer-title">{win.title || "Sistema"}</h3>
            {domain && <span className="system-viewer-domain">{domain}</span>}
          </div>
        </div>

        <div
          className="system-viewer-actions"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Si es un sitio con bloqueo por política de seguridad (solo relevante en modo Web) */}
          {!isDesktop && isRestricted && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleOpenPopup}
              title="Abrir como ventana independiente de aplicación (sin bloqueos de iframe ni de red institucional)"
              style={{ fontSize: "0.75rem", padding: "0.25rem 0.55rem" }}
            >
              <span>Ventana directa</span>
            </button>
          )}

          {/* Minimizar al dock */}
          <button
            type="button"
            className="icon-btn"
            onClick={onMinimize}
            title="Minimizar al dock inferior"
            aria-label="Minimizar"
          >
            <MinusIcon size={15} />
          </button>

          {/* Ventana completa / Restaurar */}
          <button
            type="button"
            className="btn btn-secondary btn-sm system-viewer-fullscreen-btn"
            onClick={onToggleFullscreen}
            title={win.isFullscreen ? "Restaurar ventana" : "Ventana completa (100% de pantalla)"}
          >
            {win.isFullscreen ? <MinimizeIcon size={14} /> : <MaximizeIcon size={14} />}
            <span>{win.isFullscreen ? "Restaurar" : "Ventana completa"}</span>
          </button>

          {/* Abrir en pestaña externa / navegador predeterminado */}
          <button
            type="button"
            className="btn btn-primary btn-sm system-viewer-external-btn"
            onClick={handleOpenTab}
            title={isDesktop ? "Abrir en el navegador predeterminado de Windows" : "Abrir en una pestaña completa del navegador"}
          >
            <ExternalLinkIcon size={14} />
            <span>{isDesktop ? "Navegador externo" : "Abrir en pestaña completa"}</span>
          </button>

          {/* Cerrar */}
          <button
            type="button"
            className="icon-btn system-viewer-close-btn"
            onClick={onClose}
            aria-label="Cerrar ventana"
            title="Cerrar ventana"
          >
            <XIcon size={17} />
          </button>
        </div>
      </header>

      {/* MODO DESKTOP: Barra de navegación completa con Atrás, Adelante, Recargar, URL (HTTP/HTTPS) y Abrir Externo */}
      {isDesktop ? (
        <BrowserToolbar
          url={currentUrl}
          onNavigate={handleNavigate}
          onBack={handleBack}
          onForward={handleForward}
          onReload={handleReload}
          onOpenExternal={handleOpenTab}
        />
      ) : (
        <>
          {/* MODO WEB: Barra de navegación interna / Controles de YouTube */}
          {isYouTube && (
            <form onSubmit={handleYtSubmit} className="system-youtube-bar">
              <span className="system-youtube-tag">▶ YouTube</span>
              <input
                type="text"
                className="field-input system-youtube-input"
                placeholder="Buscar canción, artista o pegar link de YouTube..."
                value={ytQuery}
                onChange={(e) => setYtQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm" style={{ whiteSpace: "nowrap" }}>
                Reproducir
              </button>
            </form>
          )}

          {/* Si es un sitio restringido y está en modo iframe o proxy, mostrar barra para volver al portal */}
          {isRestricted && viewMode !== "portal" && (
            <div className="system-viewer-hint-bar">
              <InfoIcon size={14} />
              <span style={{ flex: 1 }}>
                Modo: <strong>{viewMode === "proxy" ? "Proxy Desbloqueador" : "Iframe Forzado"}</strong>. Si la página no carga, usa "Ventana directa".
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ fontSize: "0.72rem", padding: "0.15rem 0.45rem" }}
                onClick={() => setViewMode("portal")}
              >
                Ver opciones de conexión
              </button>
            </div>
          )}
        </>
      )}

      <div className="system-viewer-body">
        {/* Escudo invisible durante el arrastre o redimensión para que el WebView o iframe no capture los eventos del ratón */}
        {isInteracting && (
          <div
            className="system-drag-shield"
            style={{ cursor: isResizingThis ? "nwse-resize" : "grabbing", zIndex: 9999 }}
          />
        )}

        {/* CONTENIDO DESKTOP: Marco de montaje para WebView2 nativo */}
        {isDesktop ? (
          <div ref={viewportRef} className="browser-desktop-viewport">
            {wvStatus === "loading" && (
              <div className="browser-desktop-loading-view fade-in">
                <span className="spinner" />
                <span className="browser-desktop-loading-text">Iniciando navegador integrado...</span>
              </div>
            )}
            {wvStatus === "error" && (
              <div className="browser-desktop-error-view fade-in">
                <h4>No se pudo iniciar el navegador nativo</h4>
                <p>Ocurrió un problema de inicialización de WebView2 en tu sistema.</p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={initDesktopBrowser}
                  style={{ marginTop: "0.5rem" }}
                >
                  Reintentar conexión
                </button>
              </div>
            )}
          </div>
        ) : (
          /* CONTENIDO WEB: PORTAL O IFRAME EXISTENTE */
          viewMode === "portal" ? (
            <div className="system-portal-hub fade-in">
              <div className="system-portal-card">
                <div className="system-portal-header">
                  <span className="system-portal-emoji">{suggestBookmarkIcon(safeUrl)}</span>
                  <div>
                    <h3 className="system-portal-title">{win.title || domain}</h3>
                    <span className="system-portal-badge">🔒 Conexión Institucional Protegida</span>
                  </div>
                </div>

                <div className="system-portal-url-box">
                  <span className="system-portal-lock">🔒</span>
                  <span className="system-portal-url-text">{safeUrl}</span>
                </div>

                <p className="system-portal-desc">
                  Esta plataforma ({domain}) activa políticas oficiales de seguridad (<code>X-Frame-Options</code>) para proteger tus sesiones y contraseñas contra ataques externos.
                </p>

                <div className="system-portal-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-lg system-portal-main-btn"
                    onClick={handleOpenPopup}
                  >
                    🚀 Abrir en Pestaña Integrada de Sistema
                  </button>

                  <div className="system-portal-sub-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setViewMode("proxy");
                        setLoading(true);
                      }}
                      title="Cargar a través de un proxy que remueve cabeceras de bloqueo"
                    >
                      🌐 Probar Modo Proxy
                    </button>

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setViewMode("iframe");
                        setLoading(true);
                      }}
                      title="Cargar directamente en la ventana (funciona si tienes extensión anti-frame)"
                    >
                      ⚡ Intentar incrustar
                    </button>
                  </div>
                </div>

                <div className="system-portal-tip">
                  💡 <strong>¿Quieres que TODO cargue dentro de este cuadro sin ventanas adicionales?</strong>
                  <p style={{ margin: "0.25rem 0 0", fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                    Instala la extensión gratuita <strong>Ignore X-Frame-Options</strong> en tu Chrome o Edge y ningún sitio podrá bloquear tus ventanas en LINced.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {loading && (
                <div className="system-viewer-loader">
                  <span className="spinner" />
                  <span>Cargando sistema...</span>
                </div>
              )}

              <iframe
                src={iframeSrc}
                title={win.title || "Vista del sistema"}
                className="system-viewer-iframe"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                onLoad={() => setLoading(false)}
              />
            </>
          )
        )}
      </div>

      {/* Controladores interactivos de redimensión con el ratón (Bordes y Esquinas) */}
      {!win.isFullscreen && (
        <>
          <div
            className="system-resize-handle handle-e"
            onMouseDown={(e) => onStartResize(win.id, "e", e)}
            onTouchStart={(e) => onStartResize(win.id, "e", e)}
            title="Arrastra con el ratón para cambiar el ancho"
          />
          <div
            className="system-resize-handle handle-s"
            onMouseDown={(e) => onStartResize(win.id, "s", e)}
            onTouchStart={(e) => onStartResize(win.id, "s", e)}
            title="Arrastra con el ratón para cambiar la altura"
          />
          <div
            className="system-resize-handle handle-w"
            onMouseDown={(e) => onStartResize(win.id, "w", e)}
            onTouchStart={(e) => onStartResize(win.id, "w", e)}
            title="Arrastra con el ratón para cambiar el ancho"
          />
          <div
            className="system-resize-handle handle-sw"
            onMouseDown={(e) => onStartResize(win.id, "sw", e)}
            onTouchStart={(e) => onStartResize(win.id, "sw", e)}
            title="Arrastra con el ratón para redimensionar"
          />
          <div
            className="system-resize-handle handle-se"
            onMouseDown={(e) => onStartResize(win.id, "se", e)}
            onTouchStart={(e) => onStartResize(win.id, "se", e)}
            title="Arrastra con el ratón para hacer más grande o pequeña la ventana"
          >
            <span className="resize-corner-indicator" />
          </div>
        </>
      )}
    </div>
  );
}

export default function SystemViewerModal({
  windows,
  setWindows,
  onOpenSystem,
  onCloseWindow,
  isOpen,
  url,
  title,
  onClose,
}) {
  // Soporte bidireccional (modo lista multi-ventana o prop singular)
  const isMulti = Array.isArray(windows);

  // Lista local si se usó la prop tradicional (isOpen, url, title)
  const [singleWindow, setSingleWindow] = useState(null);

  useEffect(() => {
    if (!isMulti) {
      if (isOpen && url) {
        setSingleWindow({
          id: "single-1",
          url,
          title: title || "Sistema",
          isFullscreen: false,
          isMinimized: false,
          x: Math.max(15, (window.innerWidth - Math.min(window.innerWidth - 30, 960)) / 2),
          y: Math.max(15, (window.innerHeight - Math.min(window.innerHeight - 60, 620)) / 2),
          width: Math.min(window.innerWidth - 30, 960),
          height: Math.min(window.innerHeight - 60, 620),
          zIndex: 250,
        });
      } else {
        setSingleWindow(null);
      }
    }
  }, [isMulti, isOpen, url, title]);

  const activeList = useMemo(
    () => (isMulti ? windows : singleWindow ? [singleWindow] : []),
    [isMulti, windows, singleWindow]
  );

  const isDesktop = useMemo(() => isTauriDesktop(), []);

  // Estado de arrastre y redimensión
  const [draggingId, setDraggingId] = useState(null);
  const [resizingState, setResizingState] = useState(null);

  // Ref de interacción continua optimizada con requestAnimationFrame
  const interactionRef = useRef({
    rafId: null,
    type: null, // "drag" | "resize" | null
    id: null,
    direction: null,
    startX: 0,
    startY: 0,
    winStartX: 0,
    winStartY: 0,
    winStartW: 0,
    winStartH: 0,
    offsetX: 1,
    offsetY: 86,
    vpWidth: 0,
    vpHeight: 0,
    lastClientX: 0,
    lastClientY: 0,
    currentPos: null,
  });

  // Marcadores personalizados desde localStorage sincronizados en tiempo real
  const [bookmarks, setBookmarks] = useState(getStoredBookmarks);
  const [addBookmarkModal, setAddBookmarkModal] = useState(false);
  const [newBmkTitle, setNewBmkTitle] = useState("");
  const [newBmkUrl, setNewBmkUrl] = useState("");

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

  const updateWindow = useCallback(
    (id, updater) => {
      if (isMulti) {
        setWindows((prev) =>
          prev.map((w) => (w.id === id ? (typeof updater === "function" ? updater(w) : { ...w, ...updater }) : w))
        );
      } else {
        setSingleWindow((prev) =>
          prev && prev.id === id ? (typeof updater === "function" ? updater(prev) : { ...prev, ...updater }) : prev
        );
      }
    },
    [isMulti, setWindows]
  );

  const focusWindow = useCallback(
    (id) => {
      if (isMulti) {
        setWindows((prev) => {
          const topZ = prev.reduce((max, w) => Math.max(max, w.zIndex || 100), 100) + 1;
          return prev.map((w) => (w.id === id ? { ...w, zIndex: topZ, isMinimized: false } : w));
        });
      }
    },
    [isMulti, setWindows]
  );

  const closeWindow = useCallback(
    (id) => {
      closeDesktopBrowser({ id }).catch(() => {});
      if (isMulti) {
        if (onCloseWindow) onCloseWindow(id);
        else setWindows((prev) => prev.filter((w) => w.id !== id));
      } else {
        setSingleWindow(null);
        onClose?.();
      }
    },
    [isMulti, onCloseWindow, setWindows, onClose]
  );

  // Iniciar arrastre con cálculo de offset del viewport
  const startDrag = useCallback(
    (id, e) => {
      // Ignorar inmediatamente si el puntero se posó sobre botones, inputs, enlaces o barras
      if (e.target?.closest?.("button, input, a, .system-viewer-actions, .browser-toolbar, .icon-btn")) {
        return;
      }

      const win = activeList.find((w) => w.id === id);
      if (!win || win.isFullscreen) return;

      focusWindow(id);

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      const winEl = document.getElementById(`system-window-${id}`);
      const vpEl = winEl?.querySelector(".browser-desktop-viewport");
      let offsetX = 1;
      let offsetY = 86;
      let vpWidth = win.width - 2;
      let vpHeight = win.height - 88;

      if (winEl && vpEl) {
        const winRect = winEl.getBoundingClientRect();
        const vpRect = vpEl.getBoundingClientRect();
        offsetX = Math.round(vpRect.left - winRect.left);
        offsetY = Math.round(vpRect.top - winRect.top);
        vpWidth = Math.round(vpRect.width);
        vpHeight = Math.round(vpRect.height);
      }

      interactionRef.current = {
        rafId: null,
        type: "drag",
        id,
        direction: null,
        startX: clientX,
        startY: clientY,
        winStartX: win.x,
        winStartY: win.y,
        winStartW: win.width,
        winStartH: win.height,
        offsetX,
        offsetY,
        vpWidth,
        vpHeight,
        lastClientX: clientX,
        lastClientY: clientY,
        currentPos: { x: win.x, y: win.y },
      };

      setDraggingId(id);
    },
    [activeList, focusWindow]
  );

  // Iniciar redimensión con cálculo de offset del viewport
  const startResize = useCallback(
    (id, direction, e) => {
      e.stopPropagation();
      e.preventDefault();
      const win = activeList.find((w) => w.id === id);
      if (!win || win.isFullscreen) return;

      focusWindow(id);

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      const winEl = document.getElementById(`system-window-${id}`);
      const vpEl = winEl?.querySelector(".browser-desktop-viewport");
      let offsetX = 1;
      let offsetY = 86;

      if (winEl && vpEl) {
        const winRect = winEl.getBoundingClientRect();
        const vpRect = vpEl.getBoundingClientRect();
        offsetX = Math.round(vpRect.left - winRect.left);
        offsetY = Math.round(vpRect.top - winRect.top);
      }

      interactionRef.current = {
        rafId: null,
        type: "resize",
        id,
        direction,
        startX: clientX,
        startY: clientY,
        winStartX: win.x,
        winStartY: win.y,
        winStartW: win.width,
        winStartH: win.height,
        offsetX,
        offsetY,
        vpWidth: win.width - offsetX - 1,
        vpHeight: win.height - offsetY - 1,
        lastClientX: clientX,
        lastClientY: clientY,
        currentPos: { x: win.x, y: win.y, width: win.width, height: win.height },
      };

      setResizingState({ id, direction });
    },
    [activeList, focusWindow]
  );

  // Movimiento global sincronizado vía requestAnimationFrame durante redimensión
  useEffect(() => {
    if (!resizingState) return;

    const handleMove = (e) => {
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      const inter = interactionRef.current;
      inter.lastClientX = clientX;
      inter.lastClientY = clientY;

      if (!inter.rafId) {
        inter.rafId = requestAnimationFrame(() => {
          inter.rafId = null;
          if (inter.type !== "resize" || !inter.id) return;

          const deltaX = inter.lastClientX - inter.startX;
          const deltaY = inter.lastClientY - inter.startY;

          const MIN_W = 340;
          const MIN_H = 220;
          const MAX_W = window.innerWidth - 10;
          const MAX_H = window.innerHeight - 30;

          let nextX = inter.winStartX;
          let nextY = inter.winStartY;
          let nextW = inter.winStartW;
          let nextH = inter.winStartH;

          const dir = inter.direction;

          if (dir.includes("e")) {
            nextW = Math.max(MIN_W, Math.min(MAX_W - nextX, inter.winStartW + deltaX));
          }
          if (dir.includes("s")) {
            nextH = Math.max(MIN_H, Math.min(MAX_H - nextY, inter.winStartH + deltaY));
          }
          if (dir.includes("w")) {
            const proposedW = inter.winStartW - deltaX;
            if (proposedW >= MIN_W) {
              nextX = Math.max(0, inter.winStartX + deltaX);
              nextW = proposedW;
            }
          }

          inter.currentPos = { x: nextX, y: nextY, width: nextW, height: nextH };

          // 1. Actualización inmediata del DOM
          const winEl = document.getElementById(`system-window-${inter.id}`);
          if (winEl) {
            winEl.style.left = `${nextX}px`;
            winEl.style.top = `${nextY}px`;
            winEl.style.width = `${nextW}px`;
            winEl.style.height = `${nextH}px`;
          }

          // 2. Sincronización exacta del WebView2 nativo
          if (isDesktop) {
            const wvW = Math.max(10, nextW - inter.offsetX - 1);
            const wvH = Math.max(10, nextH - inter.offsetY - 1);
            updateDesktopBrowserBounds({
              id: inter.id,
              x: nextX + inter.offsetX,
              y: nextY + inter.offsetY,
              width: wvW,
              height: wvH,
            }).catch(() => {});
          }
        });
      }
    };

    const handleEnd = () => {
      const inter = interactionRef.current;
      if (inter.rafId) {
        cancelAnimationFrame(inter.rafId);
        inter.rafId = null;
      }
      const finalPos = inter.currentPos || {
        x: inter.winStartX,
        y: inter.winStartY,
        width: inter.winStartW,
        height: inter.winStartH,
      };
      const winId = inter.id;
      inter.type = null;
      inter.id = null;

      updateWindow(winId, {
        x: finalPos.x,
        y: finalPos.y,
        width: finalPos.width,
        height: finalPos.height,
      });
      setResizingState(null);

      // Re-sincronización precisa tras finalizar redimensión
      if (isDesktop && winId) {
        setTimeout(() => {
          const winEl = document.getElementById(`system-window-${winId}`);
          const vpEl = winEl?.querySelector(".browser-desktop-viewport");
          if (vpEl) {
            const rect = vpEl.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              updateDesktopBrowserBounds({
                id: winId,
                x: rect.left,
                y: rect.top,
                width: rect.width,
                height: rect.height,
              }).catch(() => {});
            }
          }
        }, 30);
      }
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    window.addEventListener("mouseup", handleEnd);
    window.addEventListener("touchmove", handleMove, { passive: true });
    window.addEventListener("touchend", handleEnd);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleEnd);
      window.removeEventListener("touchmove", handleMove);
      window.removeEventListener("touchend", handleEnd);
      if (interactionRef.current.rafId) {
        cancelAnimationFrame(interactionRef.current.rafId);
        interactionRef.current.rafId = null;
      }
    };
  }, [resizingState, isDesktop, updateWindow]);

  // Movimiento global sincronizado vía requestAnimationFrame durante arrastre
  useEffect(() => {
    if (!draggingId) return;

    const handleMove = (e) => {
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      const inter = interactionRef.current;
      inter.lastClientX = clientX;
      inter.lastClientY = clientY;

      if (!inter.rafId) {
        inter.rafId = requestAnimationFrame(() => {
          inter.rafId = null;
          if (inter.type !== "drag" || !inter.id) return;

          const deltaX = inter.lastClientX - inter.startX;
          const deltaY = inter.lastClientY - inter.startY;

          const targetX = Math.max(0, Math.min(window.innerWidth - 180, inter.winStartX + deltaX));
          const targetY = Math.max(0, Math.min(window.innerHeight - 80, inter.winStartY + deltaY));

          inter.currentPos = { x: targetX, y: targetY };

          // 1. Mover visualmente el DOM de la ventana de inmediato
          const winEl = document.getElementById(`system-window-${inter.id}`);
          if (winEl) {
            winEl.style.left = `${targetX}px`;
            winEl.style.top = `${targetY}px`;
          }

          // 2. Mover el WebView2 nativo en sincronía perfecta (sin lag de frames)
          if (isDesktop) {
            updateDesktopBrowserBounds({
              id: inter.id,
              x: targetX + inter.offsetX,
              y: targetY + inter.offsetY,
              width: inter.vpWidth,
              height: inter.vpHeight,
            }).catch(() => {});
          }
        });
      }
    };

    const handleEnd = () => {
      const inter = interactionRef.current;
      if (inter.rafId) {
        cancelAnimationFrame(inter.rafId);
        inter.rafId = null;
      }
      const finalPos = inter.currentPos || { x: inter.winStartX, y: inter.winStartY };
      const winId = inter.id;
      inter.type = null;
      inter.id = null;

      updateWindow(winId, { x: finalPos.x, y: finalPos.y });
      setDraggingId(null);

      // Re-sincronización precisa al asentar posición final
      if (isDesktop && winId) {
        setTimeout(() => {
          const winEl = document.getElementById(`system-window-${winId}`);
          const vpEl = winEl?.querySelector(".browser-desktop-viewport");
          if (vpEl) {
            const rect = vpEl.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              updateDesktopBrowserBounds({
                id: winId,
                x: rect.left,
                y: rect.top,
                width: rect.width,
                height: rect.height,
              }).catch(() => {});
            }
          }
        }, 30);
      }
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    window.addEventListener("mouseup", handleEnd);
    window.addEventListener("touchmove", handleMove, { passive: true });
    window.addEventListener("touchend", handleEnd);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleEnd);
      window.removeEventListener("touchmove", handleMove);
      window.removeEventListener("touchend", handleEnd);
      if (interactionRef.current.rafId) {
        cancelAnimationFrame(interactionRef.current.rafId);
        interactionRef.current.rafId = null;
      }
    };
  }, [draggingId, isDesktop, updateWindow]);

  // Tecla Escape para cerrar la ventana activa
  useEffect(() => {
    if (activeList.length === 0) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        // Encuentra la ventana con mayor z-index
        const sorted = [...activeList].sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0));
        const topWin = sorted[0];
        if (topWin) {
          if (topWin.isFullscreen) {
            updateWindow(topWin.id, { isFullscreen: false });
          } else {
            closeWindow(topWin.id);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeList, updateWindow, closeWindow]);

  // Abrir marcador en una ventana
  const handleLaunchBookmark = (bmk) => {
    if (onOpenSystem) {
      onOpenSystem(bmk.url, bmk.title);
    } else if (isMulti) {
      // Si no hay onOpenSystem directo, creamos la ventana
      setWindows((prev) => {
        const topZ = prev.reduce((max, w) => Math.max(max, w.zIndex || 100), 100) + 1;
        const offset = (prev.length % 3) * 35;
        const newWin = {
          id: Date.now().toString(),
          url: bmk.url,
          title: bmk.title,
          isFullscreen: false,
          isMinimized: false,
          x: Math.max(20, 50 + offset),
          y: Math.max(20, 50 + offset),
          width: Math.min(window.innerWidth - 40, 880),
          height: Math.min(window.innerHeight - 80, 580),
          zIndex: topZ,
        };
        if (prev.length >= 3) return [...prev.slice(1), newWin];
        return [...prev, newWin];
      });
    } else {
      setSingleWindow({
        id: Date.now().toString(),
        url: bmk.url,
        title: bmk.title,
        isFullscreen: false,
        isMinimized: false,
        x: 40,
        y: 40,
        width: Math.min(window.innerWidth - 30, 960),
        height: Math.min(window.innerHeight - 60, 620),
        zIndex: 250,
      });
    }
  };

  // Guardar nuevo marcador
  const handleCreateBookmark = (e) => {
    e.preventDefault();
    if (!newBmkUrl.trim()) return;
    const cleanUrl = getSafeUrl(newBmkUrl);
    const title = newBmkTitle.trim() || getDomain(cleanUrl) || "Marcador";
    const icon = suggestBookmarkIcon(cleanUrl);
    const nextList = [...bookmarks, { id: Date.now().toString(), title, url: cleanUrl, icon, color: "#3b82f6" }];
    setBookmarks(nextList);
    saveStoredBookmarks(nextList);
    setNewBmkTitle("");
    setNewBmkUrl("");
    setAddBookmarkModal(false);
  };

  if (activeList.length === 0) return null;

  // Ventana con mayor z-index
  const topZ = activeList.reduce((max, w) => Math.max(max, w.zIndex || 0), 0);

  return (
    <div className="system-window-container">
      {/* Escudo global invisible durante arrastre o redimensión para garantizar captura continua sin interrupciones */}
      {Boolean(draggingId || resizingState) && (
        <div
          className="system-global-interaction-shield"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            cursor: resizingState ? "nwse-resize" : "grabbing",
            pointerEvents: "auto",
            userSelect: "none",
            WebkitUserSelect: "none",
          }}
        />
      )}

      {/* Ventanas activas (hasta 3) */}
      {activeList.map((win) => {
        if (win.isMinimized) return null;
        return (
          <SystemWindowItem
            key={win.id}
            win={win}
            isActive={win.zIndex === topZ}
            isDraggingThis={draggingId === win.id}
            isResizingThis={resizingState?.id === win.id}
            onFocus={() => focusWindow(win.id)}
            onToggleFullscreen={() => updateWindow(win.id, (prev) => ({ ...prev, isFullscreen: !prev.isFullscreen }))}
            onMinimize={() => updateWindow(win.id, { isMinimized: true })}
            onClose={() => closeWindow(win.id)}
            onStartDrag={startDrag}
            onStartResize={startResize}
          />
        );
      })}

      {/* Dock flotante inferior: pestañas de ventanas abiertas + marcadores rápidos */}
      <div className="system-dock fade-in">
        {/* Pestañas de ventanas activas */}
        <div className="system-dock-windows">
          {activeList.map((w) => (
            <div
              key={w.id}
              className={`system-dock-tab ${w.zIndex === topZ && !w.isMinimized ? "is-active" : ""}`}
              onClick={() => {
                if (w.isMinimized) {
                  updateWindow(w.id, { isMinimized: false });
                  focusWindow(w.id);
                } else if (w.zIndex === topZ) {
                  updateWindow(w.id, { isMinimized: true });
                } else {
                  focusWindow(w.id);
                }
              }}
              title={w.isMinimized ? "Restaurar ventana" : "Traer al frente / Minimizar"}
            >
              <CodeIcon size={14} />
              <span>{w.title.slice(0, 18)}</span>
              <button
                type="button"
                className="system-dock-tab-close"
                onClick={(e) => {
                  e.stopPropagation();
                  closeWindow(w.id);
                }}
                title="Cerrar ventana"
              >
                <XIcon size={12} />
              </button>
            </div>
          ))}
        </div>

        {/* Marcadores rápidos guardados por el usuario */}
        {bookmarks.length > 0 && (
          <>
            <div className="system-dock-divider" />
            <div className="system-dock-bookmarks">
              {bookmarks.slice(0, 8).map((bmk) => (
                <button
                  key={bmk.id}
                  type="button"
                  className="system-dock-bookmark-btn"
                  onClick={() => handleLaunchBookmark(bmk)}
                  title={`Abrir ${bmk.title} en LINced`}
                >
                  <span>{bmk.icon || "🌐"}</span>
                  <span>{bmk.title}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Mini modal para agregar marcador */}
      {addBookmarkModal && (
        <div
          className="modal-overlay fade-in"
          style={{ zIndex: 1200 }}
          onClick={() => setAddBookmarkModal(false)}
        >
          <div
            className="modal-card"
            style={{ maxWidth: "420px", pointerEvents: "auto" }}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="modal-close" onClick={() => setAddBookmarkModal(false)}>
              <XIcon size={16} />
            </button>
            <h3 className="modal-title" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <BookmarkIcon size={18} />
              <span>Añadir marcador rápido</span>
            </h3>
            <p className="modal-message">
              Guarda tus páginas o redes favoritas (YouTube, Spotify, etc.) para abrirlas con un clic.
            </p>

            <form onSubmit={handleCreateBookmark} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              <div>
                <label className="field-label">Título del marcador</label>
                <input
                  className="field-input"
                  placeholder="Ej. YouTube, Spotify, Mi Sistema..."
                  value={newBmkTitle}
                  onChange={(e) => setNewBmkTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">URL del sitio</label>
                <input
                  className="field-input"
                  placeholder="https://... o youtube.com"
                  value={newBmkUrl}
                  onChange={(e) => setNewBmkUrl(e.target.value)}
                  required
                />
              </div>

              <div className="modal-actions" style={{ marginTop: "0.5rem" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setAddBookmarkModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar marcador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
