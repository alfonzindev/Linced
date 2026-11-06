/* =========================================================
   FILE: src/components/browser/BrowserToolbar.jsx
   PURPOSE: Barra de navegación para el navegador integrado
   en LINced Desktop. Permite navegación atrás/adelante,
   recarga, edición directa de URLs (HTTP y HTTPS), alternar
   protocolo y apertura en el navegador externo del sistema.
   ========================================================= */

import React, { useState, useEffect } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  RotateIcon,
  ExternalLinkIcon,
  LockIcon,
  AlertTriangleIcon,
} from "../icons/Icons";
import "./BrowserToolbar.css";

export default function BrowserToolbar({
  url = "",
  onNavigate,
  onBack,
  onForward,
  onReload,
  onOpenExternal,
}) {
  const [inputUrl, setInputUrl] = useState(url);

  // Sincronizar input cuando cambie la URL entrante
  useEffect(() => {
    setInputUrl(url || "");
  }, [url]);

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (!inputUrl.trim()) return;
    onNavigate?.(inputUrl.trim());
  };

  const handleToggleProtocol = () => {
    const raw = inputUrl.trim();
    if (!raw) return;
    if (raw.toLowerCase().startsWith("http://")) {
      setInputUrl("https://" + raw.slice(7));
    } else if (raw.toLowerCase().startsWith("https://")) {
      setInputUrl("http://" + raw.slice(8));
    } else {
      setInputUrl("https://" + raw);
    }
  };

  const isHttp = inputUrl.trim().toLowerCase().startsWith("http://");
  const isHttps = inputUrl.trim().toLowerCase().startsWith("https://");

  return (
    <div
      className="browser-toolbar"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Botones de navegación histórica */}
      <div className="browser-toolbar-nav-group">
        <button
          type="button"
          className="browser-btn browser-nav-btn"
          onClick={onBack}
          title="Atrás (Página anterior)"
          aria-label="Página anterior"
        >
          <ArrowLeftIcon size={15} />
        </button>

        <button
          type="button"
          className="browser-btn browser-nav-btn"
          onClick={onForward}
          title="Adelante (Página siguiente)"
          aria-label="Página siguiente"
        >
          <ArrowRightIcon size={15} />
        </button>

        <button
          type="button"
          className="browser-btn browser-nav-btn"
          onClick={onReload}
          title="Recargar página actual"
          aria-label="Recargar"
        >
          <RotateIcon size={15} />
        </button>
      </div>

      {/* Barra de direcciones URL */}
      <form onSubmit={handleSubmit} className="browser-address-form">
        <div className={`browser-address-bar ${isHttp ? "is-http" : isHttps ? "is-https" : ""}`}>
          <div className="browser-protocol-indicator">
            <button
              type="button"
              className={`protocol-badge ${isHttp ? "protocol-http" : "protocol-https"}`}
              onClick={handleToggleProtocol}
              title={
                isHttp
                  ? "Conexión HTTP estándar (Clic para alternar a HTTPS)"
                  : "Conexión HTTPS segura (Clic para alternar a HTTP)"
              }
            >
              {isHttp ? <AlertTriangleIcon size={12} /> : <LockIcon size={12} />}
              <span>{isHttp ? "HTTP" : "HTTPS"}</span>
            </button>
          </div>

          <input
            type="text"
            className="browser-address-input"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            onFocus={(e) => e.target.select()}
            placeholder="Introduce una URL (ej. https://... o http://...)"
            spellCheck={false}
            autoCapitalize="none"
          />

          <button
            type="submit"
            className="browser-btn browser-go-btn"
            title="Ir a esta dirección (Enter)"
            aria-label="Ir"
          >
            Ir
          </button>
        </div>
      </form>

      {/* Abrir en navegador externo del sistema operativo */}
      <div className="browser-toolbar-actions-group">
        <button
          type="button"
          className="browser-btn browser-external-btn"
          onClick={onOpenExternal}
          title="Abrir en el navegador predeterminado de Windows"
          aria-label="Abrir externamente"
        >
          <ExternalLinkIcon size={14} />
          <span className="browser-external-text">Navegador externo</span>
        </button>
      </div>
    </div>
  );
}
