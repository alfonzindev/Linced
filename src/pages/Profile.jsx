/* =========================================================
   FILE: src/pages/Profile.jsx
   PURPOSE: Perfil personal del usuario. Cada usuario ve y edita
   únicamente su propio documento en Firestore; los cambios se
   guardan automáticamente con debounce (sin botones "Guardar").
   Incluye cambio de foto de perfil por subida de archivo o por URL.
   ========================================================= */

import React, { useCallback, useEffect, useRef, useState } from "react";
import Avatar from "../components/common/Avatar";
import AutosaveIndicator from "../components/common/AutosaveIndicator";
import { updateUserProfile, uploadUserAvatar } from "../services/userService";
import { debounce } from "../utils/debounce";
import { MailIcon, PhoneIcon, BriefcaseIcon, UserIcon, CameraIcon, LinkIcon, UploadIcon, XIcon } from "../components/icons/Icons";

export default function Profile({ authUser, profile, setProfile }) {
  const [status, setStatus] = useState("idle");
  const [avatarPanelOpen, setAvatarPanelOpen] = useState(false);
  const [avatarUrlInput, setAvatarUrlInput] = useState("");
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const fileInputRef = useRef(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSave = useCallback(
    debounce(async (fields) => {
      setStatus("saving");
      try {
        await updateUserProfile(authUser.uid, fields);
        setStatus("idle");
      } catch (err) {
        setStatus("error");
      }
    }, 900),
    [authUser.uid]
  );

  useEffect(() => {
    setStatus("idle");
  }, [profile?.id]);

  const handleChange = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
    setStatus("typing");
    debouncedSave({ [field]: value });
  };

  const handleAvatarUrlSubmit = async (e) => {
    e.preventDefault();
    if (!avatarUrlInput.trim()) return;
    setAvatarError("");
    setProfile((prev) => ({ ...prev, photoURL: avatarUrlInput.trim() }));
    setStatus("saving");
    try {
      await updateUserProfile(authUser.uid, { photoURL: avatarUrlInput.trim() });
      setStatus("idle");
      setAvatarUrlInput("");
      setAvatarPanelOpen(false);
    } catch (err) {
      setStatus("error");
      setAvatarError("No se pudo guardar la foto desde esa URL.");
    }
  };

  const handleAvatarFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarError("");
    setAvatarUploading(true);
    try {
      const url = await uploadUserAvatar(authUser.uid, file);
      setProfile((prev) => ({ ...prev, photoURL: url }));
      await updateUserProfile(authUser.uid, { photoURL: url });
      setAvatarPanelOpen(false);
    } catch (err) {
      setAvatarError("No se pudo subir la imagen. Intenta nuevamente.");
    } finally {
      setAvatarUploading(false);
      e.target.value = "";
    }
  };

  if (!profile) return null;

  const currentPhoto = profile.photoURL || authUser.photoURL;

  return (
    <div className="settings-page fade-in">
      <div className="page-header">
        <div>
          <h1>Perfil</h1>
          <p className="text-muted">Tu información personal, visible solo para ti.</p>
        </div>
        <AutosaveIndicator status={status} />
      </div>

      <div className="surface-card settings-card">
        <div className="profile-header-row">
          <div className="profile-avatar-wrap">
            <Avatar name={profile.displayName} photoURL={currentPhoto} size={64} />
            <button
              className="profile-avatar-edit-btn"
              onClick={() => setAvatarPanelOpen((v) => !v)}
              aria-label="Cambiar foto de perfil"
              title="Cambiar foto de perfil"
            >
              <CameraIcon size={13} />
            </button>
          </div>
          <div>
            <h3>{profile.displayName || "Usuario LINced"}</h3>
            <span className="text-muted">{authUser.email}</span>
          </div>
        </div>

        {avatarPanelOpen && (
          <div className="avatar-editor-panel fade-in">
            <div className="avatar-editor-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={avatarUploading}
              >
                <UploadIcon size={14} /> {avatarUploading ? "Subiendo..." : "Subir imagen"}
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleAvatarFileChange} />

              <form className="avatar-editor-url-form" onSubmit={handleAvatarUrlSubmit}>
                <LinkIcon size={14} />
                <input
                  className="field-input"
                  placeholder="Pega una URL de imagen..."
                  value={avatarUrlInput}
                  onChange={(e) => setAvatarUrlInput(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Usar URL
                </button>
              </form>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setAvatarPanelOpen(false)}
                aria-label="Cerrar"
              >
                <XIcon size={14} />
              </button>
            </div>
            {avatarError && <p className="avatar-editor-error">{avatarError}</p>}
          </div>
        )}

        <div className="settings-form-grid">
          <div>
            <label className="field-label">
              <UserIcon size={13} /> Nombre completo
            </label>
            <input
              className="field-input"
              value={profile.displayName || ""}
              onChange={(e) => handleChange("displayName", e.target.value)}
              placeholder="Tu nombre completo"
            />
          </div>

          <div>
            <label className="field-label">
              <MailIcon size={13} /> Correo electrónico
            </label>
            <input className="field-input" value={authUser.email || ""} disabled />
          </div>

          <div>
            <label className="field-label">
              <PhoneIcon size={13} /> Teléfono
            </label>
            <input
              className="field-input"
              value={profile.phone || ""}
              onChange={(e) => handleChange("phone", e.target.value)}
              placeholder="+51 900 000 000"
            />
          </div>

          <div>
            <label className="field-label">
              <BriefcaseIcon size={13} /> Profesión
            </label>
            <input
              className="field-input"
              value={profile.profession || ""}
              onChange={(e) => handleChange("profession", e.target.value)}
              placeholder="Ej. Desarrollador Web"
            />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <label className="field-label">Descripción</label>
            <textarea
              className="field-input"
              rows={4}
              value={profile.description || ""}
              onChange={(e) => handleChange("description", e.target.value)}
              placeholder="Cuéntanos brevemente sobre ti..."
              style={{ resize: "vertical" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
