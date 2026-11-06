/* =========================================================
   FILE: src/components/documents/StorageUsageBar.jsx
   PURPOSE: Barra de almacenamiento por perfil — muestra espacio
   usado, disponible, total, plan actual y cantidad de archivos/carpetas.
   ========================================================= */

import React from "react";
import { formatBytes } from "../../utils/constants";
import { HardDriveIcon } from "../icons/Icons";

export default function StorageUsageBar({ profile, plan, compact = false }) {
  const used = profile?.storageUsedBytes || 0;
  const limit = profile?.customStorageLimitBytes || plan?.storageLimitBytes || (5 * 1024 * 1024 * 1024);
  const available = Math.max(0, limit - used);
  const percentage = Math.min(100, Math.round((used / limit) * 100)) || (used > 0 ? 1 : 0);
  const isOverLimit = used > limit;

  let barTone = "var(--accent-500)";
  if (percentage >= 90) barTone = "var(--danger-solid)";
  else if (percentage >= 75) barTone = "var(--warning-solid)";

  if (compact) {
    return (
      <div className="storage-bar-compact">
        <div className="storage-bar-compact-label">
          <span>{formatBytes(used)} de {formatBytes(limit)}</span>
          <span>{percentage}%</span>
        </div>
        <div className="storage-progress-track">
          <div
            className="storage-progress-fill"
            style={{ width: `${percentage}%`, background: barTone }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="surface-card storage-usage-card">
      <div className="storage-usage-header">
        <div className="storage-usage-title">
          <span className="storage-icon-wrap">
            <HardDriveIcon size={18} />
          </span>
          <div>
            <strong>Almacenamiento de tu espacio</strong>
            <p className="text-muted">
              Plan actual: <span className="badge badge-info">{plan?.name || "BASIC"}</span>
              {profile?.customStorageLimitBytes ? " (Personalizado)" : ""}
            </p>
          </div>
        </div>

        <div className="storage-usage-stats">
          <div className="storage-stat-pill">
            <span className="text-muted">Usado:</span>
            <strong>{formatBytes(used)}</strong>
          </div>
          <div className="storage-stat-pill">
            <span className="text-muted">Disponible:</span>
            <strong>{formatBytes(available)}</strong>
          </div>
          <div className="storage-stat-pill">
            <span className="text-muted">Total:</span>
            <strong>{formatBytes(limit)}</strong>
          </div>
          <div className="storage-stat-pill">
            <span className="text-muted">Archivos:</span>
            <strong>{profile?.filesCount || 0}</strong>
          </div>
          <div className="storage-stat-pill">
            <span className="text-muted">Carpetas:</span>
            <strong>{profile?.foldersCount || 0}</strong>
          </div>
        </div>
      </div>

      <div className="storage-progress-track">
        <div
          className="storage-progress-fill"
          style={{ width: `${percentage}%`, background: barTone }}
        />
      </div>

      {isOverLimit && (
        <div className="storage-warning-msg">
          Has superado el almacenamiento asignado ({formatBytes(used)} de {formatBytes(limit)}). Elimina archivos innecesarios para permitir nuevas subidas.
        </div>
      )}
    </div>
  );
}
