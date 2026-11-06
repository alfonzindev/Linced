/* =========================================================
   FILE: src/utils/embedUtils.js
   PURPOSE: Utilidades para transformar URLs a formatos embebibles
   (YouTube, Spotify, etc.), detectar servicios con restricciones
   de iframe y gestionar los marcadores rápidos.
   ========================================================= */

export const getSafeUrl = (raw) => {
  if (!raw) return "";
  const trimmed = String(raw).trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

export const getDomain = (targetUrl) => {
  try {
    const parsed = new URL(getSafeUrl(targetUrl));
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

// Convierte enlaces estándar a su versión oficial embebible en iframe
export const toEmbedUrl = (rawUrl) => {
  const safe = getSafeUrl(rawUrl);
  if (!safe) return "";

  try {
    const urlObj = new URL(safe);
    const host = urlObj.hostname.toLowerCase();

    // YouTube: siempre convertir a youtube-nocookie para que nunca se bloquee en iframe
    if (host.includes("youtube.com") || host.includes("youtu.be")) {
      if (host.includes("youtu.be")) {
        const videoId = urlObj.pathname.slice(1).split("?")[0];
        if (videoId) return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`;
      }
      if (urlObj.pathname.includes("/watch")) {
        const v = urlObj.searchParams.get("v");
        if (v) return `https://www.youtube-nocookie.com/embed/${v}?autoplay=1`;
      }
      if (urlObj.pathname.includes("/shorts/")) {
        const videoId = urlObj.pathname.split("/shorts/")[1]?.split("/")[0]?.split("?")[0];
        if (videoId) return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`;
      }
      if (urlObj.pathname.includes("/playlist")) {
        const list = urlObj.searchParams.get("list");
        if (list) return `https://www.youtube-nocookie.com/embed/videoseries?list=${list}`;
      }
      if (urlObj.pathname.startsWith("/embed/")) {
        return safe.replace("youtube.com", "youtube-nocookie.com");
      }
      // Si el usuario escribe youtube.com o búsqueda general
      const query = urlObj.searchParams.get("search_query") || "musica en vivo tendencias";
      return `https://www.youtube-nocookie.com/embed?listType=search&list=${encodeURIComponent(query)}`;
    }

    // Spotify: convertir siempre a embed funcional
    if (host.includes("spotify.com") && !urlObj.pathname.startsWith("/embed/")) {
      if (!urlObj.pathname || urlObj.pathname === "/") {
        return "https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M";
      }
      return `https://open.spotify.com/embed${urlObj.pathname}${urlObj.search}`;
    }

    // Vimeo
    if (host.includes("vimeo.com") && !host.includes("player.vimeo.com")) {
      const parts = urlObj.pathname.split("/").filter(Boolean);
      const vimeoId = parts[parts.length - 1];
      if (/^\d+$/.test(vimeoId)) {
        return `https://player.vimeo.com/video/${vimeoId}`;
      }
    }

    // Google Docs / Sheets
    if (host.includes("docs.google.com") && urlObj.pathname.endsWith("/edit")) {
      return safe.replace(/\/edit(\?.*)?$/, "/preview");
    }

    return safe;
  } catch {
    return safe;
  }
};

// Genera enlace a través de proxy seguro para intentar remover cabeceras X-Frame-Options
export const getProxyUrl = (rawUrl) => {
  const safe = getSafeUrl(rawUrl);
  if (!safe) return "";
  return `https://corsproxy.io/?url=${encodeURIComponent(safe)}`;
};

// Identifica sitios que por seguridad estricta del navegador (X-Frame-Options o CSP) bloquean iframes
export const isStrictFramingSite = (rawUrl) => {
  const domain = getDomain(rawUrl).toLowerCase();
  const restrictedPatterns = [
    "blackboard",
    "senati",
    "netflix",
    "disneyplus",
    "primevideo",
    "max.com",
    "hbomax",
    "instagram",
    "facebook",
    "twitter",
    "x.com",
    "whatsapp",
    "tiktok",
  ];
  return restrictedPatterns.some((pattern) => domain.includes(pattern));
};

// Marcadores por defecto: VACÍO (el usuario crea sus propios marcadores desde cero)
export const DEFAULT_BOOKMARKS = [];

export const BOOKMARKS_STORAGE_KEY = "linced-custom-bookmarks";

// Auto-detectar icono o emoji según la URL o dominio
export const suggestBookmarkIcon = (rawUrl) => {
  const domain = getDomain(rawUrl).toLowerCase();
  if (domain.includes("youtube.com") || domain.includes("youtu.be")) return "▶️";
  if (domain.includes("spotify.com")) return "🎵";
  if (domain.includes("netflix.com")) return "🎬";
  if (domain.includes("disneyplus.com") || domain.includes("disney.com")) return "✨";
  if (domain.includes("chatgpt.com") || domain.includes("openai.com")) return "🤖";
  if (domain.includes("github.com")) return "🐙";
  if (domain.includes("whatsapp.com")) return "💬";
  if (domain.includes("twitch.tv")) return "👾";
  if (domain.includes("google.com")) return "🔍";
  if (domain.includes("senati")) return "🎓";
  if (domain.includes("canva.com")) return "🎨";
  if (domain.includes("figma.com")) return "📐";
  if (domain.includes("twitter.com") || domain.includes("x.com")) return "🐦";
  if (domain.includes("facebook.com") || domain.includes("instagram.com")) return "📸";
  if (domain.includes("drive.google.com") || domain.includes("docs.google.com")) return "📄";
  return "🌐";
};

export const getStoredBookmarks = () => {
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // Limpiar mocks predeterminados si existían previamente de pruebas
    const hasOnlyOldMocks =
      parsed.length > 0 &&
      parsed.every((b) =>
        ["youtube", "spotify", "chatgpt", "github", "whatsapp", "netflix", "disney", "google"].includes(b.id)
      );
    if (hasOnlyOldMocks) {
      localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify([]));
      return [];
    }

    return parsed;
  } catch {
    return [];
  }
};

export const saveStoredBookmarks = (bookmarks) => {
  try {
    localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(bookmarks));
    // Notifica a todas las pestañas y componentes que los marcadores cambiaron
    window.dispatchEvent(new CustomEvent("linced-bookmarks-changed", { detail: bookmarks }));
  } catch (err) {
    console.error("No se pudieron guardar los marcadores:", err);
  }
};
