/* =========================================================
   FILE: src/App.js
   PURPOSE: Componente raíz de LINced. Controla el estado de
   autenticación de Firebase, la preferencia de tema (claro/oscuro),
   y el ruteo mínimo por query string o pathname para:
   - Portafolio público ("?share=<id>")
   - Documentos/Carpetas compartidos públicamente ("?docShare=<token>" o "/share/<token>")
   - Central Administrativo ("?central=1", "?view=central" o "/central")
   - Dashboard autenticado y Login.
   ========================================================= */

import React, { useEffect, useState } from "react";
import { auth } from "./firebase/firebaseConfig";
import { onAuthStateChanged, signOut } from "firebase/auth";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import PublicPortfolio from "./pages/PublicPortfolio";
import PublicDocumentShare from "./pages/PublicDocumentShare";
import { updateThemePreference } from "./services/userService";
import { LOGO_URL } from "./utils/constants";
import { isTauriDesktop } from "./services/desktopBrowserService";
import { listenToDeviceRevocation } from "./services/deviceLinkService";

import "./styles/global.css";
import "./styles/sidebar.css";
import "./styles/topbar.css";
import "./styles/dashboard.css";
import "./styles/projects.css";
import "./styles/documents.css";
import "./styles/central.css";
import "./styles/notifications.css";
import "./styles/modal.css";
import "./styles/settings.css";
import "./styles/login.css";
import "./styles/tasks.css";
import "./styles/notes.css";
import "./styles/calendar.css";
import "./styles/share.css";
import "./styles/responsive.css";

const THEME_STORAGE_KEY = "linced-theme";

const getShareIdFromUrl = () => new URLSearchParams(window.location.search).get("share");

const getDocShareTokenFromUrl = () => {
  const params = new URLSearchParams(window.location.search);
  const tokenParam = params.get("docShare");
  if (tokenParam) return tokenParam;
  const path = window.location.pathname;
  if (path.startsWith("/share/")) {
    const segments = path.replace("/share/", "").split("/");
    return segments[0] || null;
  }
  return null;
};

const getInitialViewFromUrl = () => {
  const params = new URLSearchParams(window.location.search);
  if (params.get("central") === "1" || params.get("view") === "central" || window.location.pathname === "/central") {
    return "central";
  }
  return params.get("view") || "home";
};

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_STORAGE_KEY) || "light");
  const [shareId] = useState(getShareIdFromUrl);
  const [docShareToken] = useState(getDocShareTokenFromUrl);
  const [initialView] = useState(getInitialViewFromUrl);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // En LINced Desktop, escuchar revocación remota en tiempo real desde LINced Web
  useEffect(() => {
    if (!user || !isTauriDesktop()) return;

    const unsubscribe = listenToDeviceRevocation(user.uid, async () => {
      try {
        await signOut(auth);
        alert("Este dispositivo ha sido desvinculado desde LINced Web.");
      } catch (err) {
        console.error("Error al cerrar sesión tras revocación remota:", err);
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [user]);

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    if (user) updateThemePreference(user.uid, nextTheme);
  };

  if (loading) {
    return (
      <div className="full-page-loader">
        <img src={LOGO_URL} alt="LINced" className="loader-logo" />
        <span className="spinner" /> Cargando LINced...
      </div>
    );
  }

  // Portafolio público: se muestra siempre que la URL traiga "?share="
  if (shareId) {
    return <PublicPortfolio shareId={shareId} currentUser={user} authResolved={!loading} />;
  }

  // Documento o carpeta compartido públicamente mediante token
  if (docShareToken) {
    return <PublicDocumentShare shareToken={docShareToken} currentUser={user} />;
  }

  return (
    <div className="App">
      {user ? (
        <Dashboard
          user={user}
          toggleTheme={toggleTheme}
          currentTheme={theme}
          initialView={initialView}
        />
      ) : (
        <Login />
      )}
    </div>
  );
}
