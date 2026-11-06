/* =========================================================
   FILE: src/pages/Central.jsx
   PURPOSE: Central Administrativo exclusivo para SUPERADMIN en LINced.
   Control integral de Dashboard global, Perfiles, Usuarios, Planes,
   Almacenamiento individual, Archivos, Compartidos y Auditoría.
   ========================================================= */

import React, { useCallback, useEffect, useState } from "react";
import {
  getAdminDashboardMetrics,
  toggleUserBlock,
  changeUserPlanAdmin,
  adjustUserStorageAdmin,
  changeUserRoleAdmin,
  getAdminAuditLogs,
  logAdminAudit,
} from "../services/adminService";
import { getAllUsers, createManualUserProfile } from "../services/userService";
import { getPlans, updatePlan } from "../services/planService";
import { getAllSharedResources, toggleShareStatus } from "../services/documentShareService";
import { formatBytes } from "../utils/constants";
import { timeAgo } from "../utils/dateUtils";
import Avatar from "../components/common/Avatar";
import {
  ShieldIcon,
  UsersIcon,
  HardDriveIcon,
  FolderIcon,
  ShareIcon,
  SearchIcon,
  PlusIcon,
  PencilIcon,
  BanIcon,
  AlertTriangleIcon,
  ArrowLeftIcon,
  RotateIcon,
  XIcon,
} from "../components/icons/Icons";

export default function Central({
  currentUser,
  profile,
  onBackToApp,
  showAlert,
}) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState(null);
  const [users, setUsers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [shares, setShares] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Modales
  const [storageModalUser, setStorageModalUser] = useState(null);
  const [newStorageGB, setNewStorageGB] = useState(10);
  const [planModalPlan, setPlanModalPlan] = useState(null);
  const [newPlanGB, setNewPlanGB] = useState(5);
  const [newPlanMaxFileMB, setNewPlanMaxFileMB] = useState(200);
  const [newPlanAllowShare, setNewPlanAllowShare] = useState(true);
  const [newPlanAllowEditor, setNewPlanAllowEditor] = useState(true);
  const [createProfileOpen, setCreateProfileOpen] = useState(false);
  const [newProfileData, setNewProfileData] = useState({
    displayName: "",
    email: "",
    profession: "",
    planId: "basic",
    role: "user",
  });

  const loadCentralData = useCallback(async () => {
    setLoading(true);
    try {
      const [metricsData, usersData, plansData, sharesData, logsData] = await Promise.all([
        getAdminDashboardMetrics().catch(() => null),
        getAllUsers().catch(() => []),
        getPlans().catch(() => []),
        getAllSharedResources().catch(() => []),
        getAdminAuditLogs().catch(() => []),
      ]);
      setMetrics(metricsData);
      setUsers(usersData || []);
      setPlans(plansData || []);
      setShares(sharesData || []);
      setAuditLogs(logsData || []);
    } catch (err) {
      console.warn("Error cargando Central:", err);
      showAlert?.("Error", "No se pudieron cargar los datos de Central.", "error");
    } finally {
      setLoading(false);
    }
  }, [showAlert]);

  useEffect(() => {
    loadCentralData();
  }, [loadCentralData]);

  // Bloquear / Desbloquear
  const handleToggleBlock = async (targetUser) => {
    const isCurrentlyBlocked = targetUser.status === "blocked";
    try {
      await toggleUserBlock(currentUser, targetUser, !isCurrentlyBlocked);
      await loadCentralData();
      showAlert?.(
        !isCurrentlyBlocked ? "Usuario bloqueado" : "Usuario desbloqueado",
        `La cuenta de ${targetUser.displayName || targetUser.email} fue ${!isCurrentlyBlocked ? "bloqueada" : "restaurada"}.`,
        "info"
      );
    } catch (err) {
      showAlert?.("Error", "No se pudo cambiar el estado de la cuenta.", "error");
    }
  };

  // Cambiar plan de usuario
  const handleChangePlan = async (targetUser, newPlanId) => {
    try {
      await changeUserPlanAdmin(currentUser, targetUser, newPlanId);
      await loadCentralData();
      showAlert?.("Plan actualizado", `Se asignó el plan "${newPlanId.toUpperCase()}" a ${targetUser.displayName}.`, "success");
    } catch (err) {
      showAlert?.("Error", "No se pudo cambiar el plan.", "error");
    }
  };

  // Identifica si es el propietario principal (Cesitar) para protegerlo
  const isOwnerUser = (targetUser) => {
    const name = (targetUser?.displayName || "").toLowerCase();
    const email = (targetUser?.email || "").toLowerCase();
    return name.includes("cesitar") || name.includes("diaz") || email.includes("cesitar") || email.includes("alfon");
  };

  // Designar o cambiar rol de usuario (user, admin, superadmin)
  const handleChangeRole = async (targetUser, newRole) => {
    if (isOwnerUser(targetUser) && newRole !== "superadmin") {
      showAlert?.("Acción restringida", "No se puede remover el rol de superadministrador al propietario del sistema.", "warning");
      return;
    }
    try {
      await changeUserRoleAdmin(currentUser, targetUser, newRole);
      setUsers((prev) =>
        prev.map((item) => (item.id === targetUser.id ? { ...item, role: newRole } : item))
      );
      showAlert?.(
        "Rol actualizado",
        `Se ha designado el rol "${newRole.toUpperCase()}" para ${targetUser.displayName || targetUser.email}.`,
        "success"
      );
      await loadCentralData();
    } catch (err) {
      console.error("Error al actualizar rol:", err);
      showAlert?.("Error", "No se pudo actualizar el rol del usuario.", "error");
    }
  };

  // Guardar almacenamiento personalizado
  const handleSaveCustomStorage = async (e) => {
    e.preventDefault();
    if (!storageModalUser) return;
    const bytes = Number(newStorageGB) * 1024 * 1024 * 1024;
    try {
      await adjustUserStorageAdmin(currentUser, storageModalUser, bytes);
      setStorageModalUser(null);
      await loadCentralData();
      showAlert?.("Almacenamiento actualizado", `Nueva capacidad fijada en ${newStorageGB} GB.`, "success");
    } catch (err) {
      showAlert?.("Error", "No se pudo actualizar el almacenamiento.", "error");
    }
  };

  // Guardar edición de plan
  const handleSavePlanSettings = async (e) => {
    e.preventDefault();
    if (!planModalPlan) return;
    try {
      const storageBytes = Number(newPlanGB) * 1024 * 1024 * 1024;
      const maxFileBytes = Number(newPlanMaxFileMB) * 1024 * 1024;
      await updatePlan(planModalPlan.id, {
        storageLimitBytes: storageBytes,
        maxFileSizeBytes: maxFileBytes,
        allowShare: newPlanAllowShare,
        allowEditorLink: newPlanAllowEditor,
      });
      await logAdminAudit(currentUser, {
        action: "CONFIGURAR_PLAN",
        detail: `SUPERADMIN actualizó los parámetros del plan ${planModalPlan.name}.`,
      });
      setPlanModalPlan(null);
      await loadCentralData();
      showAlert?.("Plan guardado", `Parámetros del plan ${planModalPlan.name} actualizados en Firestore.`, "success");
    } catch (err) {
      showAlert?.("Error", "No se pudo actualizar el plan.", "error");
    }
  };

  // Crear usuario manual
  const handleCreateManualUser = async (e) => {
    e.preventDefault();
    if (!newProfileData.displayName.trim()) return;
    try {
      await createManualUserProfile(newProfileData);
      await logAdminAudit(currentUser, {
        action: "CREAR_USUARIO_MANUAL",
        detail: `SUPERADMIN creó manualmente el perfil de ${newProfileData.displayName}.`,
      });
      setCreateProfileOpen(false);
      setNewProfileData({ displayName: "", email: "", profession: "", planId: "basic", role: "user" });
      await loadCentralData();
      showAlert?.("Perfil creado", "El perfil fue creado correctamente en Central.", "success");
    } catch (err) {
      showAlert?.("Error", "No se pudo crear el perfil manual.", "error");
    }
  };

  // Revocar / activar share desde Central
  const handleToggleShare = async (share) => {
    try {
      await toggleShareStatus(share.token, !share.active);
      await loadCentralData();
      showAlert?.(
        !share.active ? "Enlace reactivado" : "Enlace revocado",
        "El estado del enlace público fue actualizado.",
        "info"
      );
    } catch (err) {
      showAlert?.("Error", "No se pudo alterar el enlace.", "error");
    }
  };

  // Filtrado de usuarios
  const filteredUsers = users.filter((u) => {
    const q = searchQuery.toLowerCase();
    return (
      (u.displayName && u.displayName.toLowerCase().includes(q)) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u.profession && u.profession.toLowerCase().includes(q)) ||
      (u.planId && u.planId.toLowerCase().includes(q))
    );
  });

  return (
    <div className="central-page fade-in">
      {/* Header de Central */}
      <div className="central-header">
        <div className="central-title-row">
          <span className="central-shield-icon">
            <ShieldIcon size={26} />
          </span>
          <div>
            <h1>Central Administrativo</h1>
            <p className="text-muted">
              Panel exclusivo de control, planes, almacenamiento y auditoría de LINced.
            </p>
          </div>
        </div>

        <button className="btn btn-secondary" onClick={onBackToApp}>
          <ArrowLeftIcon size={16} /> Volver a mi espacio
        </button>
      </div>

      {/* Navegación por pestañas de Central */}
      <div className="central-nav-tabs scroll-hidden">
        {[
          { key: "dashboard", label: "Dashboard" },
          { key: "profiles", label: `Perfiles y Usuarios (${users.length})` },
          { key: "plans", label: "Planes" },
          { key: "storage", label: "Almacenamiento" },
          { key: "shares", label: `Compartidos (${shares.length})` },
          { key: "activity", label: "Auditoría de Actividad" },
        ].map((tab) => (
          <button
            key={tab.key}
            className={`central-tab-btn ${activeTab === tab.key ? "central-tab-active" : ""}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="full-page-loader" style={{ minHeight: "350px" }}>
          <span className="spinner" /> Cargando Central Administrativo...
        </div>
      ) : (
        <div className="central-tab-content">
          {/* TAB 1: DASHBOARD */}
          {activeTab === "dashboard" && (
            <div className="central-dashboard-view">
              <div className="central-stats-grid">
                <div className="surface-card central-stat-card">
                  <span className="central-stat-icon text-info">
                    <UsersIcon size={22} />
                  </span>
                  <div>
                    <span className="text-muted">Usuarios Totales</span>
                    <h2>{metrics?.totalUsers || 0}</h2>
                    <small className="text-success">{metrics?.activeUsers || 0} activos · </small>
                    <small className="text-danger">{metrics?.blockedUsers || 0} bloqueados</small>
                  </div>
                </div>

                <div className="surface-card central-stat-card">
                  <span className="central-stat-icon text-accent">
                    <HardDriveIcon size={22} />
                  </span>
                  <div>
                    <span className="text-muted">Espacio Utilizado Total</span>
                    <h2>{formatBytes(metrics?.totalStorageUsedBytes || 0)}</h2>
                    <small className="text-muted">En todos los perfiles</small>
                  </div>
                </div>

                <div className="surface-card central-stat-card">
                  <span className="central-stat-icon text-warning">
                    <FolderIcon size={22} />
                  </span>
                  <div>
                    <span className="text-muted">Archivos y Carpetas</span>
                    <h2>{metrics?.totalFiles || 0} archivos</h2>
                    <small className="text-muted">{metrics?.totalFolders || 0} carpetas creadas</small>
                  </div>
                </div>

                <div className="surface-card central-stat-card">
                  <span className="central-stat-icon text-violet">
                    <ShareIcon size={22} />
                  </span>
                  <div>
                    <span className="text-muted">Recursos Compartidos</span>
                    <h2>{metrics?.totalShares || 0} enlaces</h2>
                    <small className="text-success">{metrics?.activeShares || 0} activos actualmente</small>
                  </div>
                </div>
              </div>

              {/* Distribución de Planes */}
              <div className="surface-card central-card">
                <h3>Distribución de Planes</h3>
                <div className="plans-distribution-row">
                  <div className="plan-dist-bar-item">
                    <div className="plan-dist-label">
                      <strong>BASIC (5 GB)</strong>
                      <span>{metrics?.planDistribution?.basic || 0} usuarios</span>
                    </div>
                    <div className="storage-progress-track">
                      <div
                        className="storage-progress-fill"
                        style={{
                          width: `${metrics?.totalUsers ? ((metrics.planDistribution.basic / metrics.totalUsers) * 100) : 0}%`,
                          background: "var(--info-solid)",
                        }}
                      />
                    </div>
                  </div>

                  <div className="plan-dist-bar-item">
                    <div className="plan-dist-label">
                      <strong>WAO (25 GB)</strong>
                      <span>{metrics?.planDistribution?.wao || 0} usuarios</span>
                    </div>
                    <div className="storage-progress-track">
                      <div
                        className="storage-progress-fill"
                        style={{
                          width: `${metrics?.totalUsers ? ((metrics.planDistribution.wao / metrics.totalUsers) * 100) : 0}%`,
                          background: "var(--violet-solid)",
                        }}
                      />
                    </div>
                  </div>

                  <div className="plan-dist-bar-item">
                    <div className="plan-dist-label">
                      <strong>FULL (100 GB)</strong>
                      <span>{metrics?.planDistribution?.full || 0} usuarios</span>
                    </div>
                    <div className="storage-progress-track">
                      <div
                        className="storage-progress-fill"
                        style={{
                          width: `${metrics?.totalUsers ? ((metrics.planDistribution.full / metrics.totalUsers) * 100) : 0}%`,
                          background: "var(--warning-solid)",
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Auditoría reciente */}
              <div className="surface-card central-card">
                <div className="section-heading">
                  <h3>Últimas Acciones Administrativas</h3>
                  <button className="link-accent" onClick={() => setActiveTab("activity")}>
                    Ver historial completo
                  </button>
                </div>
                {auditLogs.length === 0 ? (
                  <p className="text-muted">Aún no hay registros de auditoría administrativa.</p>
                ) : (
                  <ul className="audit-mini-list">
                    {auditLogs.slice(0, 5).map((log) => (
                      <li key={log.id} className="audit-mini-item">
                        <span className="activity-dot" style={{ background: "var(--accent-500)" }} />
                        <div className="audit-mini-text">
                          <strong>{log.action}</strong>: {log.detail}
                        </div>
                        <span className="text-muted" style={{ fontSize: "0.75rem" }}>
                          {timeAgo(log.createdAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: PERFILES Y USUARIOS */}
          {activeTab === "profiles" && (
            <div className="central-users-view">
              <div className="central-toolbar-row">
                <div className="topbar-search central-search">
                  <SearchIcon size={16} />
                  <input
                    type="text"
                    placeholder="Buscar por nombre, correo, profesión o plan..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <button
                  className="btn btn-primary"
                  onClick={() => setCreateProfileOpen(true)}
                >
                  <PlusIcon size={16} /> Crear perfil manual
                </button>
              </div>

              <div className="surface-card central-table-wrap">
                <table className="central-table">
                  <thead>
                    <tr>
                      <th>Usuario</th>
                      <th>Rol</th>
                      <th>Plan</th>
                      <th>Almacenamiento</th>
                      <th>Archivos / Carpetas</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => {
                      const isBlocked = u.status === "blocked" || u.status === "suspended";
                      const used = u.storageUsedBytes || 0;
                      const customLimit = u.customStorageLimitBytes;
                      return (
                        <tr key={u.id} className={isBlocked ? "user-row-blocked" : ""}>
                          <td>
                            <div className="user-profile-cell">
                              <Avatar name={u.displayName} photoURL={u.photoURL} size={34} />
                              <div>
                                <strong>{u.displayName || "Sin nombre"}</strong>
                                <small className="text-muted">{u.email || "Sin correo"}</small>
                              </div>
                            </div>
                          </td>

                          <td>
                            {isOwnerUser(u) ? (
                              <span className="badge badge-violet" title="Propietario del sistema">
                                <ShieldIcon size={12} /> Superadmin
                              </span>
                            ) : (
                              <select
                                className={`role-select-inline ${
                                  u.role === "superadmin"
                                    ? "role-superadmin"
                                    : u.role === "admin"
                                    ? "role-admin"
                                    : "role-user"
                                }`}
                                value={u.role || "user"}
                                onChange={(e) => handleChangeRole(u, e.target.value)}
                                title="Designar nivel de acceso / permisos"
                              >
                                <option value="user">Usuario</option>
                                <option value="admin">Admin (Central)</option>
                                <option value="superadmin">Superadmin</option>
                              </select>
                            )}
                          </td>

                          <td>
                            <select
                              className="plan-select-inline"
                              value={u.planId || "basic"}
                              onChange={(e) => handleChangePlan(u, e.target.value)}
                              title="Cambiar plan de almacenamiento"
                            >
                              <option value="basic">BASIC (5 GB)</option>
                              <option value="wao">WAO (25 GB)</option>
                              <option value="full">FULL (100 GB)</option>
                            </select>
                          </td>

                          <td>
                            <div className="storage-cell-info">
                              <span><strong>{formatBytes(used)}</strong> usado</span>
                              {customLimit && (
                                <small className="badge badge-info" style={{ fontSize: "0.7rem" }}>
                                  Límite: {formatBytes(customLimit)}
                                </small>
                              )}
                            </div>
                          </td>

                          <td>
                            <span>{u.filesCount || 0} arch. / {u.foldersCount || 0} carp.</span>
                          </td>

                          <td>
                            <span className={`badge ${isBlocked ? "badge-danger" : "badge-success"}`}>
                              {isBlocked ? "Bloqueado" : "Activo"}
                            </span>
                          </td>

                          <td>
                            <div className="central-actions-cell">
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                  setStorageModalUser(u);
                                  setNewStorageGB(
                                    u.customStorageLimitBytes
                                      ? Math.round(u.customStorageLimitBytes / (1024 * 1024 * 1024))
                                      : 10
                                  );
                                }}
                                title="Ajustar almacenamiento individual"
                              >
                                <HardDriveIcon size={14} /> Espacio
                              </button>

                              <button
                                className={`btn ${isBlocked ? "btn-secondary" : "btn-danger"} btn-sm`}
                                onClick={() => handleToggleBlock(u)}
                                title={isBlocked ? "Desbloquear cuenta" : "Bloquear cuenta"}
                              >
                                {isBlocked ? <RotateIcon size={14} /> : <BanIcon size={14} />}
                                {isBlocked ? "Desbloquear" : "Bloquear"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: PLANES */}
          {activeTab === "plans" && (
            <div className="central-plans-view">
              <p className="text-muted" style={{ marginBottom: "1rem" }}>
                Configura los parámetros globales de los planes. Los cambios se guardan directamente en Firestore.
              </p>

              <div className="central-plans-grid">
                {plans.map((p) => {
                  const gb = Math.round((p.storageLimitBytes || 0) / (1024 * 1024 * 1024));
                  const maxMb = Math.round((p.maxFileSizeBytes || 0) / (1024 * 1024));
                  return (
                    <div key={p.id} className="surface-card plan-admin-card">
                      <div className="plan-card-head">
                        <h3>{p.name}</h3>
                        <span className="badge badge-info">{gb} GB</span>
                      </div>
                      <p className="text-muted">{p.description || "Sin descripción"}</p>

                      <ul className="plan-specs-list">
                        <li><strong>Almacenamiento:</strong> {gb} GB ({formatBytes(p.storageLimitBytes)})</li>
                        <li><strong>Tamaño máx. por archivo:</strong> {maxMb} MB</li>
                        <li><strong>Compartir archivos:</strong> {p.allowShare ? "Habilitado" : "Deshabilitado"}</li>
                        <li><strong>Modo Editor en enlace:</strong> {p.allowEditorLink ? "Habilitado" : "Deshabilitado"}</li>
                      </ul>

                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setPlanModalPlan(p);
                          setNewPlanGB(gb);
                          setNewPlanMaxFileMB(maxMb);
                          setNewPlanAllowShare(p.allowShare ?? true);
                          setNewPlanAllowEditor(p.allowEditorLink ?? true);
                        }}
                      >
                        <PencilIcon size={14} /> Modificar capacidad y límites
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: ALMACENAMIENTO */}
          {activeTab === "storage" && (
            <div className="central-storage-view">
              <div className="surface-card central-card">
                <h3>Gestión de Almacenamiento por Perfil</h3>
                <p className="text-muted">
                  Puedes aumentar o reducir el almacenamiento de cualquier usuario de forma personalizada.
                  Si reduces la cuota por debajo del espacio actualmente usado, sus archivos se conservarán intactos y se activará una advertencia.
                </p>

                <div className="central-table-wrap" style={{ marginTop: "1rem" }}>
                  <table className="central-table">
                    <thead>
                      <tr>
                        <th>Perfil</th>
                        <th>Plan Base</th>
                        <th>Total Asignado</th>
                        <th>Espacio Usado</th>
                        <th>Espacio Libre</th>
                        <th>Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => {
                        const used = u.storageUsedBytes || 0;
                        const plan = plans.find((p) => p.id === u.planId) || { storageLimitBytes: 5 * 1024 * 1024 * 1024 };
                        const limit = u.customStorageLimitBytes || plan.storageLimitBytes;
                        const free = Math.max(0, limit - used);
                        const isOver = used > limit;

                        return (
                          <tr key={u.id}>
                            <td>
                              <strong>{u.displayName || u.email}</strong>
                            </td>
                            <td>{u.planId?.toUpperCase() || "BASIC"}</td>
                            <td>
                              <strong>{formatBytes(limit)}</strong>
                              {u.customStorageLimitBytes && <small className="text-info"> (personalizado)</small>}
                            </td>
                            <td>
                              <span className={isOver ? "text-danger" : ""}>{formatBytes(used)}</span>
                            </td>
                            <td>
                              <span className={isOver ? "text-danger" : "text-success"}>
                                {isOver ? `Excedido (${formatBytes(used - limit)})` : formatBytes(free)}
                              </span>
                            </td>
                            <td>
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                  setStorageModalUser(u);
                                  setNewStorageGB(Math.round(limit / (1024 * 1024 * 1024)));
                                }}
                              >
                                Modificar cuota
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: COMPARTIDOS */}
          {activeTab === "shares" && (
            <div className="central-shares-view">
              <div className="surface-card central-card">
                <h3>Recursos y Enlaces Compartidos en el Sistema</h3>
                <p className="text-muted">
                  Supervisa y revoca cualquier enlace público activo generado por los usuarios.
                </p>

                {shares.length === 0 ? (
                  <p className="text-muted" style={{ padding: "2rem 0", textAlign: "center" }}>
                    No hay enlaces compartidos registrados en el sistema.
                  </p>
                ) : (
                  <div className="central-table-wrap" style={{ marginTop: "1rem" }}>
                    <table className="central-table">
                      <thead>
                        <tr>
                          <th>Tipo</th>
                          <th>Token / Enlace</th>
                          <th>Propietario</th>
                          <th>Permiso</th>
                          <th>Accesos</th>
                          <th>Expiración</th>
                          <th>Estado</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {shares.map((s) => (
                          <tr key={s.id}>
                            <td>
                              <span className="badge badge-info">{s.itemType === "folder" ? "Carpeta" : "Archivo"}</span>
                            </td>
                            <td>
                              <code>{s.token}</code>
                            </td>
                            <td>{s.ownerName || s.ownerId}</td>
                            <td>
                              <span className={`badge ${s.permission === "editor" ? "badge-warning" : "badge-neutral"}`}>
                                {s.permission === "editor" ? "Editor" : "Lector"}
                              </span>
                            </td>
                            <td>{s.accessCount || 0} visitas</td>
                            <td>{s.expiresAt ? new Date(s.expiresAt).toLocaleDateString() : "Sin expirar"}</td>
                            <td>
                              <span className={`badge ${s.active ? "badge-success" : "badge-danger"}`}>
                                {s.active ? "Activo" : "Revocado"}
                              </span>
                            </td>
                            <td>
                              <button
                                className={`btn ${s.active ? "btn-danger" : "btn-secondary"} btn-sm`}
                                onClick={() => handleToggleShare(s)}
                              >
                                {s.active ? "Revocar" : "Reactivar"}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: AUDITORÍA */}
          {activeTab === "activity" && (
            <div className="central-audit-view">
              <div className="surface-card central-card">
                <h3>Historial de Auditoría Administrativa</h3>
                <p className="text-muted">Registro inmutable de acciones realizadas por el SUPERADMIN.</p>

                {auditLogs.length === 0 ? (
                  <p className="text-muted" style={{ padding: "2rem 0" }}>
                    No hay registros de auditoría aún.
                  </p>
                ) : (
                  <ul className="audit-full-list">
                    {auditLogs.map((log) => (
                      <li key={log.id} className="audit-full-item">
                        <div className="audit-badge-wrap">
                          <span className="badge badge-info">{log.action}</span>
                          <span className="text-muted" style={{ fontSize: "0.78rem" }}>
                            {timeAgo(log.createdAt)} ({new Date(log.createdAt).toLocaleString()})
                          </span>
                        </div>
                        <p className="audit-detail-text">{log.detail}</p>
                        <small className="text-muted">Ejecutado por: {log.adminName}</small>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL: AJUSTAR ALMACENAMIENTO INDIVIDUAL */}
      {storageModalUser && (
        <div className="modal-backdrop fade-in" onClick={() => setStorageModalUser(null)}>
          <div className="modal-card central-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <span className="modal-icon-badge">
                  <HardDriveIcon size={20} />
                </span>
                <div>
                  <h3>Ajustar Almacenamiento</h3>
                  <p className="text-muted">Cuota de espacio individual personalizada</p>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn modal-close-btn"
                onClick={() => setStorageModalUser(null)}
                aria-label="Cerrar"
              >
                <XIcon size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCustomStorage} className="central-modal-body">
              <div className="modal-user-summary-card">
                <Avatar name={storageModalUser.displayName} photoURL={storageModalUser.photoURL} size={42} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ display: "block", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                    {storageModalUser.displayName || "Usuario LINced"}
                  </strong>
                  <small className="text-muted" style={{ display: "block" }}>
                    {storageModalUser.email || "Sin correo"}
                  </small>
                  <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.35rem", fontSize: "0.78rem" }}>
                    <span className="badge badge-info">
                      Plan: {(storageModalUser.planId || "basic").toUpperCase()}
                    </span>
                    <span className="text-muted">
                      Ocupado: <strong>{formatBytes(storageModalUser.storageUsedBytes || 0)}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="info-label">Capacidad asignada en Gigabytes (GB)</label>
                <input
                  type="number"
                  min="1"
                  max="5000"
                  required
                  className="input-field"
                  value={newStorageGB}
                  onChange={(e) => setNewStorageGB(e.target.value)}
                />

                <div className="storage-preset-pills">
                  <span style={{ fontSize: "0.75rem", color: "var(--text-tertiary)", alignSelf: "center", marginRight: "0.25rem" }}>
                    Valores rápidos:
                  </span>
                  {[5, 10, 25, 50, 100, 250].map((gb) => (
                    <button
                      key={gb}
                      type="button"
                      className="storage-preset-btn"
                      onClick={() => setNewStorageGB(gb)}
                    >
                      {gb} GB
                    </button>
                  ))}
                </div>
              </div>

              {Number(newStorageGB) * 1024 * 1024 * 1024 < (storageModalUser.storageUsedBytes || 0) && (
                <div className="login-alert login-alert-error" style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start", padding: "0.75rem", borderRadius: "var(--radius-md)" }}>
                  <AlertTriangleIcon size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
                  <span style={{ fontSize: "0.82rem", lineHeight: "1.4" }}>
                    El límite seleccionado ({newStorageGB} GB) es menor al espacio actualmente ocupado ({formatBytes(storageModalUser.storageUsedBytes)}). Los archivos existentes no se borrarán, pero el usuario no podrá subir nuevos contenidos.
                  </span>
                </div>
              )}

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setStorageModalUser(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar cuota
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MODIFICAR PLAN */}
      {planModalPlan && (
        <div className="modal-backdrop fade-in" onClick={() => setPlanModalPlan(null)}>
          <div className="modal-card central-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <span className="modal-icon-badge" style={{ background: "rgba(124, 58, 237, 0.15)", color: "#a78bfa" }}>
                  <ShieldIcon size={20} />
                </span>
                <div>
                  <h3>Modificar Plan: {planModalPlan.name}</h3>
                  <p className="text-muted">Ajusta los parámetros globales de capacidad y límites</p>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn modal-close-btn"
                onClick={() => setPlanModalPlan(null)}
                aria-label="Cerrar"
              >
                <XIcon size={18} />
              </button>
            </div>

            <form onSubmit={handleSavePlanSettings} className="central-modal-body">
              <div className="settings-form-grid">
                <div>
                  <label className="info-label">Almacenamiento (GB)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    className="input-field"
                    value={newPlanGB}
                    onChange={(e) => setNewPlanGB(e.target.value)}
                  />
                </div>

                <div>
                  <label className="info-label">Tamaño máx. por archivo (MB)</label>
                  <input
                    type="number"
                    min="5"
                    required
                    className="input-field"
                    value={newPlanMaxFileMB}
                    onChange={(e) => setNewPlanMaxFileMB(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                <label className="checkbox-card-item">
                  <input
                    type="checkbox"
                    checked={newPlanAllowShare}
                    onChange={(e) => setNewPlanAllowShare(e.target.checked)}
                  />
                  <div className="checkbox-card-content">
                    <strong>Permitir compartir archivos y carpetas</strong>
                    <span>Habilita la generación de enlaces públicos seguros para este plan</span>
                  </div>
                </label>

                <label className="checkbox-card-item">
                  <input
                    type="checkbox"
                    checked={newPlanAllowEditor}
                    onChange={(e) => setNewPlanAllowEditor(e.target.checked)}
                  />
                  <div className="checkbox-card-content">
                    <strong>Permitir rol de Editor mediante enlace</strong>
                    <span>Los destinatarios de enlaces compartidos podrán subir o modificar archivos</span>
                  </div>
                </label>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setPlanModalPlan(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar configuración
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREAR PERFIL MANUAL */}
      {createProfileOpen && (
        <div className="modal-backdrop fade-in" onClick={() => setCreateProfileOpen(false)}>
          <div className="modal-card central-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <span className="modal-icon-badge" style={{ background: "rgba(34, 197, 94, 0.15)", color: "#22c55e" }}>
                  <UsersIcon size={20} />
                </span>
                <div>
                  <h3>Crear Perfil Manualmente</h3>
                  <p className="text-muted">Agrega un usuario directamente desde Central</p>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn modal-close-btn"
                onClick={() => setCreateProfileOpen(false)}
                aria-label="Cerrar"
              >
                <XIcon size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateManualUser} className="central-modal-body">
              <div className="settings-form-grid">
                <div>
                  <label className="info-label">Nombre completo *</label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    placeholder="Ej. Juan Pérez"
                    value={newProfileData.displayName}
                    onChange={(e) => setNewProfileData((prev) => ({ ...prev, displayName: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="info-label">Correo electrónico</label>
                  <input
                    type="email"
                    className="input-field"
                    placeholder="correo@ejemplo.com"
                    value={newProfileData.email}
                    onChange={(e) => setNewProfileData((prev) => ({ ...prev, email: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="info-label">Profesión / Cargo</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Ej. Diseñador UI/UX"
                    value={newProfileData.profession}
                    onChange={(e) => setNewProfileData((prev) => ({ ...prev, profession: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="info-label">Plan Asignado</label>
                  <select
                    className="input-field"
                    value={newProfileData.planId}
                    onChange={(e) => setNewProfileData((prev) => ({ ...prev, planId: e.target.value }))}
                  >
                    <option value="basic">BASIC (5 GB)</option>
                    <option value="wao">WAO (25 GB)</option>
                    <option value="full">FULL (100 GB)</option>
                  </select>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="info-label">Rol de acceso a LINced</label>
                  <select
                    className="input-field"
                    value={newProfileData.role}
                    onChange={(e) => setNewProfileData((prev) => ({ ...prev, role: e.target.value }))}
                  >
                    <option value="user">Usuario Estándar (Acceso normal)</option>
                    <option value="admin">Administrador (Acceso a Central Administrativo)</option>
                    <option value="superadmin">Superadmin (Control y auditoría total)</option>
                  </select>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setCreateProfileOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={!newProfileData.displayName.trim()}>
                  Crear perfil
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
