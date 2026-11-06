/* =========================================================
   FILE: src/pages/PublicPortfolio.jsx
   PURPOSE: Página pública (sin autenticación) que muestra solo los
   proyectos seleccionados por el propietario de un enlace de
   portafolio — sin sidebar, sin topbar, sin ningún otro módulo de
   LINced. Incluye un aviso dinámico invitando a crear una cuenta,
   y respeta la desactivación del enlace por parte del propietario.
   ========================================================= */

import React, { useEffect, useState } from "react";
import PublicProjectCard from "../components/share/PublicProjectCard";
import { getPublicShare, submitEditorSuggestion } from "../services/shareService";
import { LOGO_URL } from "../utils/constants";
import Avatar from "../components/common/Avatar";
import { RocketIcon, LockIcon, ArrowLeftIcon, FolderIcon } from "../components/icons/Icons";

const REGISTER_FLAG_KEY = "linced-open-register";

const goHome = () => {
  window.location.href = `${window.location.origin}${window.location.pathname}`;
};

export default function PublicPortfolio({ shareId, currentUser, authResolved }) {
  const [loading, setLoading] = useState(true);
  const [share, setShare] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    getPublicShare(shareId)
      .then((data) => setShare(data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [shareId]);

  const handleSuggest = async (projectId, suggestion) => {
    try {
      const projectsSnapshot = await submitEditorSuggestion(shareId, share, projectId, suggestion);
      setShare((prev) => ({ ...prev, projectsSnapshot }));
    } catch (err) {
      /* silencioso: el visitante ya ve el estado "enviado" de forma optimista */
    }
  };

  const handleRegisterClick = () => {
    sessionStorage.setItem(REGISTER_FLAG_KEY, "1");
    goHome();
  };

  if (loading) {
    return (
      <div className="full-page-loader">
        <img src={LOGO_URL} alt="LINced" className="loader-logo" />
        <span className="spinner" /> Cargando portafolio...
      </div>
    );
  }

  const isUnavailable = error || !share || !share.active;

  if (isUnavailable) {
    return (
      <div className="public-portfolio-page public-portfolio-unavailable">
        <div className="public-portfolio-unavailable-card">
          <div className="modal-icon" style={{ background: "var(--danger-bg)", color: "var(--danger-text)", margin: "0 auto 1rem" }}>
            <LockIcon size={22} />
          </div>
          <h1>Este portafolio no está disponible</h1>
          <p className="text-muted">
            {share?.ownerName ? `${share.ownerName} desactivó` : "El propietario desactivó"} este enlace o ya no existe.
            Si conoces a esta persona, pídele que lo reactive desde su cuenta de LINced para poder verlo de nuevo.
          </p>
          <button className="btn btn-primary" onClick={handleRegisterClick}>
            <RocketIcon size={15} /> Crear mi propio portafolio gratis
          </button>
        </div>
      </div>
    );
  }

  const showRegisterBanner = authResolved && !currentUser;

  return (
    <div className="public-portfolio-page">
      <header className="public-portfolio-header">
        <div className="public-portfolio-brand">
          <img src={LOGO_URL} alt="LINced" className="public-portfolio-logo" />
          <span>LINced</span>
        </div>
        {authResolved && currentUser && (
          <button className="btn btn-secondary btn-sm" onClick={goHome}>
            <ArrowLeftIcon size={14} /> Ir a mi panel
          </button>
        )}
      </header>

      <div className="public-portfolio-owner">
        <Avatar name={share.ownerName} photoURL={share.ownerPhotoURL} size={56} />
        <div>
          <h1>{share.ownerName}</h1>
          <p className="text-muted">
            <FolderIcon size={13} /> Portafolio profesional · {share.projectsSnapshot.length} proyectos
          </p>
        </div>
      </div>

      {showRegisterBanner && (
        <div className="public-ad-banner">
          <RocketIcon size={22} />
          <div>
            <strong>¿Quieres tener tu propio portafolio?</strong>
            <p>Regístrate gratis y comienza tu vida profesional con LINced.</p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={handleRegisterClick}>
            Regístrate gratis
          </button>
        </div>
      )}

      <div className="projects-grid public-portfolio-grid">
        {share.projectsSnapshot.map((project) => (
          <PublicProjectCard
            key={project.id}
            project={project}
            canEdit={share.role === "editor"}
            onSuggest={handleSuggest}
          />
        ))}
      </div>

      <footer className="public-portfolio-footer">
        Creado con LINced — <button onClick={handleRegisterClick}>crea tu espacio profesional</button>
      </footer>
    </div>
  );
}

export const REGISTER_FLAG = REGISTER_FLAG_KEY;
