/* =========================================================
   FILE: src/services/adminService.js
   PURPOSE: Funcionalidades exclusivas para el SUPERADMIN en Central:
   métricas globales, control de perfiles, bloqueo/desbloqueo,
   aumento/reducción de almacenamiento y registro de auditoría.
   ========================================================= */

import { collection, addDoc, getDocs, query, orderBy, limit } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { getAllUsers, setUserAccountStatus, setUserPlan, setUserCustomStorage, setUserRole } from "./userService";
import { getPlans } from "./planService";
import { getAllSharedResources } from "./documentShareService";

const AUDIT_COLLECTION = "admin_audit";

// Registra una acción administrativa en el historial de auditoría
export const logAdminAudit = async (adminUser, { action, targetUserId = null, targetUserName = "", detail = "" }) => {
  try {
    await addDoc(collection(db, AUDIT_COLLECTION), {
      adminUid: adminUser?.uid || "admin",
      adminName: adminUser?.displayName || adminUser?.email || "SUPERADMIN",
      action,
      targetUserId,
      targetUserName,
      detail,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error al registrar auditoría administrativa:", error);
  }
};

// Obtiene los registros recientes de auditoría administrativa
export const getAdminAuditLogs = async (max = 50) => {
  try {
    const q = query(collection(db, AUDIT_COLLECTION), orderBy("createdAt", "desc"), limit(max));
    const snap = await getDocs(q);
    const logs = [];
    snap.forEach((d) => logs.push({ id: d.id, ...d.data() }));
    return logs;
  } catch (error) {
    // Si falta índice compuesto, cargar simple
    try {
      const snap = await getDocs(collection(db, AUDIT_COLLECTION));
      const logs = [];
      snap.forEach((d) => logs.push({ id: d.id, ...d.data() }));
      return logs.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, max);
    } catch {
      return [];
    }
  }
};

// Recopila todas las métricas globales para el Dashboard de Central
export const getAdminDashboardMetrics = async () => {
  try {
    const [users, plans, sharedLinks, filesSnap, foldersSnap] = await Promise.all([
      getAllUsers().catch(() => []),
      getPlans().catch(() => []),
      getAllSharedResources().catch(() => []),
      getDocs(collection(db, "files")).catch(() => ({ size: 0, forEach: () => {} })),
      getDocs(collection(db, "folders")).catch(() => ({ size: 0, forEach: () => {} })),
    ]);

    const userList = Array.isArray(users) ? users : [];
    const totalUsers = userList.length;
    const activeUsers = userList.filter((u) => u.status === "active" || !u.status).length;
    const blockedUsers = userList.filter((u) => u.status === "blocked" || u.status === "suspended").length;

    // Distribución por plan
    const planDistribution = {
      basic: 0,
      wao: 0,
      full: 0,
    };
    userList.forEach((u) => {
      const plan = (u.planId || "basic").toLowerCase();
      if (planDistribution[plan] !== undefined) {
        planDistribution[plan]++;
      } else {
        planDistribution.basic++;
      }
    });

    // Almacenamiento total utilizado sumando los perfiles y archivos
    let totalStorageUsedBytes = 0;
    if (filesSnap && typeof filesSnap.forEach === "function") {
      filesSnap.forEach((f) => {
        totalStorageUsedBytes += Number(f.data().size) || 0;
      });
    }

    const totalFiles = filesSnap?.size || 0;
    const totalFolders = foldersSnap?.size || 0;
    const totalShares = Array.isArray(sharedLinks) ? sharedLinks.length : 0;
    const activeShares = Array.isArray(sharedLinks) ? sharedLinks.filter((s) => s.active).length : 0;

    return {
      totalUsers,
      activeUsers,
      blockedUsers,
      planDistribution,
      totalStorageUsedBytes,
      totalFiles,
      totalFolders,
      totalShares,
      activeShares,
      plans: Array.isArray(plans) ? plans : [],
      users: userList,
    };
  } catch (error) {
    console.warn("Fallback en métricas de Central:", error);
    return {
      totalUsers: 0,
      activeUsers: 0,
      blockedUsers: 0,
      planDistribution: { basic: 0, wao: 0, full: 0 },
      totalStorageUsedBytes: 0,
      totalFiles: 0,
      totalFolders: 0,
      totalShares: 0,
      activeShares: 0,
      plans: [],
      users: [],
    };
  }
};

// Bloquear o desbloquear cuenta desde Central
export const toggleUserBlock = async (adminUser, targetUser, block) => {
  const newStatus = block ? "blocked" : "active";
  await setUserAccountStatus(targetUser.id, newStatus);
  await logAdminAudit(adminUser, {
    action: block ? "BLOQUEAR_USUARIO" : "DESBLOQUEAR_USUARIO",
    targetUserId: targetUser.id,
    targetUserName: targetUser.displayName || targetUser.email,
    detail: `El administrador ${block ? "bloqueó" : "desbloqueó"} la cuenta de ${targetUser.displayName || targetUser.email}.`,
  });
};

// Cambiar plan desde Central
export const changeUserPlanAdmin = async (adminUser, targetUser, newPlanId) => {
  await setUserPlan(targetUser.id, newPlanId);
  await logAdminAudit(adminUser, {
    action: "CAMBIAR_PLAN",
    targetUserId: targetUser.id,
    targetUserName: targetUser.displayName || targetUser.email,
    detail: `Plan cambiado a "${newPlanId.toUpperCase()}" para ${targetUser.displayName || targetUser.email}.`,
  });
};

// Ajustar almacenamiento personalizado desde Central
export const adjustUserStorageAdmin = async (adminUser, targetUser, newStorageLimitBytes) => {
  await setUserCustomStorage(targetUser.id, newStorageLimitBytes);
  const gb = (newStorageLimitBytes / (1024 * 1024 * 1024)).toFixed(1);
  await logAdminAudit(adminUser, {
    action: "AJUSTAR_ALMACENAMIENTO",
    targetUserId: targetUser.id,
    targetUserName: targetUser.displayName || targetUser.email,
    detail: `Almacenamiento personalizado asignado: ${gb} GB para ${targetUser.displayName || targetUser.email}.`,
  });
};

// Designar o cambiar rol de usuario desde Central (user, admin, superadmin)
export const changeUserRoleAdmin = async (adminUser, targetUser, newRole) => {
  await setUserRole(targetUser.id, newRole);
  await logAdminAudit(adminUser, {
    action: "CAMBIAR_ROL",
    targetUserId: targetUser.id,
    targetUserName: targetUser.displayName || targetUser.email,
    detail: `Rol cambiado a "${newRole.toUpperCase()}" para ${targetUser.displayName || targetUser.email}.`,
  });
};

