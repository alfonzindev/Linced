/* =========================================================
   FILE: src/components/common/Avatar.jsx
   PURPOSE: Avatar de usuario. Usa automáticamente la foto de Google
   cuando el usuario inició sesión con ese proveedor; si no hay foto,
   muestra las iniciales sobre un fondo de color estable.
   ========================================================= */

import React, { useState } from "react";

const COLORS = ["#2563eb", "#7c3aed", "#16a34a", "#d97706", "#e11d48", "#0891b2"];

const getInitials = (name = "") => {
  const clean = name.trim();
  if (!clean) return "U";
  const parts = clean.split(" ").filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

const getColor = (seed = "") => {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  return COLORS[Math.abs(hash) % COLORS.length];
};

export default function Avatar({ name, photoURL, size = 38 }) {
  const [imgError, setImgError] = useState(false);
  const showImage = photoURL && !imgError;

  const style = {
    width: size,
    height: size,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 700,
    fontSize: size * 0.38,
    flexShrink: 0,
    userSelect: "none",
    overflow: "hidden",
  };

  if (showImage) {
    return (
      <img
        src={photoURL}
        alt={name || "Avatar"}
        style={style}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <div style={{ ...style, background: getColor(name || "U"), color: "#fff" }}>
      {getInitials(name)}
    </div>
  );
}
