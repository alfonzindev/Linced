/* =========================================================
   FILE: src/services/desktopBrowserService.js
   PURPOSE: Servicio puente entre la interfaz React y el
   motor de WebView2 nativo de Tauri v2 para LINced Desktop.
   Detecta automáticamente si la app corre en Desktop o Web.
   ========================================================= */

export const isTauriDesktop = () => {
  if (typeof window === "undefined") return false;
  return Boolean(window.__TAURI_INTERNALS__ || window.__TAURI__);
};

/**
 * Invoca un comando Tauri de forma segura
 */
async function invokeTauri(cmd, args = {}) {
  if (!isTauriDesktop()) return null;

  try {
    if (window.__TAURI__?.core?.invoke) {
      return await window.__TAURI__.core.invoke(cmd, args);
    }
    if (window.__TAURI_INTERNALS__?.invoke) {
      return await window.__TAURI_INTERNALS__.invoke(cmd, args);
    }
  } catch (error) {
    console.error(`[DesktopBrowserService] Error invocando comando '${cmd}':`, error);
    throw error;
  }
  return null;
}

/**
 * Normaliza una URL ingresada por el usuario:
 * - Respeta estrictamente http:// sin forzar HTTPS
 * - Respeta https://
 * - Si no tiene protocolo, antepone https://
 */
export function normalizeBrowserUrl(inputUrl) {
  if (!inputUrl) return "";
  const trimmed = inputUrl.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

/**
 * Crea o adjunta un WebView2 hijo posicionado dentro del marco de la ventana
 */
export async function createDesktopBrowser({ id, url, x, y, width, height }) {
  if (!isTauriDesktop()) return;
  const targetUrl = normalizeBrowserUrl(url);
  return await invokeTauri("create_desktop_browser", {
    id: String(id),
    url: targetUrl,
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  });
}

/**
 * Actualiza las coordenadas y dimensiones del WebView2 nativo
 */
export async function updateDesktopBrowserBounds({ id, x, y, width, height }) {
  if (!isTauriDesktop()) return;
  return await invokeTauri("update_desktop_browser_bounds", {
    id: String(id),
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  });
}

/**
 * Navega a una nueva URL en el WebView2 indicado
 */
export async function navigateDesktopBrowser({ id, url }) {
  if (!isTauriDesktop()) return;
  const targetUrl = normalizeBrowserUrl(url);
  return await invokeTauri("navigate_desktop_browser", {
    id: String(id),
    url: targetUrl,
  });
}

/**
 * Historial atrás
 */
export async function desktopBrowserBack({ id }) {
  if (!isTauriDesktop()) return;
  return await invokeTauri("desktop_browser_back", { id: String(id) });
}

/**
 * Historial adelante
 */
export async function desktopBrowserForward({ id }) {
  if (!isTauriDesktop()) return;
  return await invokeTauri("desktop_browser_forward", { id: String(id) });
}

/**
 * Recargar página actual
 */
export async function desktopBrowserReload({ id }) {
  if (!isTauriDesktop()) return;
  return await invokeTauri("desktop_browser_reload", { id: String(id) });
}

/**
 * Controla la visibilidad (ocultar al minimizar o al mover detrás)
 */
export async function setDesktopBrowserVisible({ id, visible }) {
  if (!isTauriDesktop()) return;
  return await invokeTauri("set_desktop_browser_visible", {
    id: String(id),
    visible: Boolean(visible),
  });
}

/**
 * Trae al frente y enfoca el WebView2 nativo
 */
export async function focusDesktopBrowser({ id }) {
  if (!isTauriDesktop()) return;
  return await invokeTauri("focus_desktop_browser", { id: String(id) });
}

/**
 * Cierra y destruye limpiamente el WebView2 para evitar huérfanos
 */
export async function closeDesktopBrowser({ id }) {
  if (!isTauriDesktop()) return;
  return await invokeTauri("close_desktop_browser", { id: String(id) });
}

/**
 * Abre una URL en el navegador externo predeterminado del sistema operativo
 */
export async function openExternalUrl(url) {
  const targetUrl = normalizeBrowserUrl(url);
  if (isTauriDesktop()) {
    try {
      if (window.__TAURI__?.opener?.openUrl) {
        await window.__TAURI__.opener.openUrl(targetUrl);
        return;
      }
      await invokeTauri("plugin:opener|open_url", { url: targetUrl });
      return;
    } catch (e) {
      console.warn("[DesktopBrowserService] Fallo apertura con plugin opener, usando window.open:", e);
    }
  }
  window.open(targetUrl, "_blank", "noopener,noreferrer");
}
