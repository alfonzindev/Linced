/* =========================================================
   FILE: src/services/documentShareService.js
   PURPOSE: Gestión de enlaces públicos seguros para compartir
   archivos y carpetas: linced.web.app/share/XXXXXXXX
   Soporta roles (restringido, lector, editor), expiración,
   contador de accesos y revocación inmediata.
   ========================================================= */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  increment,
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { logActivity } from "./activityService";

const COLLECTION_NAME = "document_shares";

// Genera un token aleatorio seguro de 16 caracteres
const generateShareToken = () => {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let token = "";
  for (let i = 0; i < 16; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
};

// Crea o actualiza un enlace de compartición para un archivo o carpeta
export const createOrUpdateDocumentShare = async (
  userId,
  ownerName,
  {
    itemId,
    itemType = "file",
    permission = "reader",
    expiresAt = null,
    active = true,
  }
) => {
  try {
    // Buscar si ya existe un share activo para este item
    const q = query(
      collection(db, COLLECTION_NAME),
      where("itemId", "==", itemId),
      where("ownerId", "==", userId)
    );
    const existingSnap = await getDocs(q);

    let token = generateShareToken();
    let shareDocRef;

    if (!existingSnap.empty) {
      const existing = existingSnap.docs[0];
      token = existing.id;
      shareDocRef = doc(db, COLLECTION_NAME, token);
      await updateDoc(shareDocRef, {
        permission,
        expiresAt: expiresAt || null,
        active,
        updatedAt: new Date().toISOString(),
      });
    } else {
      shareDocRef = doc(db, COLLECTION_NAME, token);
      await setDoc(shareDocRef, {
        token,
        itemId,
        itemType,
        ownerId: userId,
        ownerName: ownerName || "Usuario LINced",
        permission,
        expiresAt: expiresAt || null,
        active,
        accessCount: 0,
        lastAccessAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    // Actualizar metadata en el documento correspondiente
    const targetCollection = itemType === "folder" ? "folders" : "files";
    await updateDoc(doc(db, targetCollection, itemId), {
      "shared.isShared": active,
      "shared.token": token,
      "shared.permission": permission,
      "shared.expiresAt": expiresAt || null,
    }).catch(() => {});

    logActivity(userId, {
      type: "document_added",
      detail: `shared_${itemType}_${permission}`,
    });

    return {
      token,
      permission,
      expiresAt,
      active,
      shareUrl: `${window.location.origin}${window.location.pathname}?docShare=${token}`,
    };
  } catch (error) {
    throw error;
  }
};

// Obtiene el estado del share para un item específico (usado en el modal)
export const getShareForItem = async (itemId) => {
  try {
    const q = query(collection(db, COLLECTION_NAME), where("itemId", "==", itemId));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const docData = snap.docs[0].data();
    return {
      ...docData,
      shareUrl: `${window.location.origin}${window.location.pathname}?docShare=${docData.token}`,
    };
  } catch (error) {
    return null;
  }
};

// Revoca o activa un enlace de compartición
export const toggleShareStatus = async (token, active) => {
  try {
    const shareRef = doc(db, COLLECTION_NAME, token);
    const snap = await getDoc(shareRef);
    if (!snap.exists()) throw new Error("Enlace no encontrado");

    const data = snap.data();
    await updateDoc(shareRef, {
      active,
      updatedAt: new Date().toISOString(),
    });

    const targetCollection = data.itemType === "folder" ? "folders" : "files";
    await updateDoc(doc(db, targetCollection, data.itemId), {
      "shared.isShared": active,
    }).catch(() => {});

    return active;
  } catch (error) {
    throw error;
  }
};

// Lectura pública por token (permite acceso SIN CUENTA)
export const getSharedResourceByToken = async (token) => {
  try {
    if (!token) return { valid: false, error: "Token no proporcionado" };

    const shareRef = doc(db, COLLECTION_NAME, token);
    const snap = await getDoc(shareRef);

    if (!snap.exists()) {
      return { valid: false, error: "El enlace no existe o fue eliminado." };
    }

    const shareData = snap.data();

    // Validar si está activo
    if (!shareData.active) {
      return { valid: false, error: "El propietario ha revocado o pausado este enlace." };
    }

    // Validar si ha expirado
    if (shareData.expiresAt && new Date(shareData.expiresAt).getTime() < Date.now()) {
      return { valid: false, error: "Este enlace ha expirado." };
    }

    // Registrar acceso de forma no bloqueante
    updateDoc(shareRef, {
      accessCount: increment(1),
      lastAccessAt: new Date().toISOString(),
    }).catch(() => {});

    // Cargar el recurso real (archivo o carpeta)
    const targetCollection = shareData.itemType === "folder" ? "folders" : "files";
    const itemSnap = await getDoc(doc(db, targetCollection, shareData.itemId));

    if (!itemSnap.exists()) {
      return { valid: false, error: "El elemento compartido ya no existe." };
    }

    const item = { id: itemSnap.id, ...itemSnap.data() };

    // Si es carpeta, obtener también sus archivos y subcarpetas contenidos
    let contents = { files: [], subfolders: [] };
    if (shareData.itemType === "folder") {
      const [filesSnap, subfoldersSnap] = await Promise.all([
        getDocs(query(collection(db, "files"), where("folderId", "==", shareData.itemId), where("isDeleted", "==", false))),
        getDocs(query(collection(db, "folders"), where("parentFolderId", "==", shareData.itemId), where("isDeleted", "==", false))),
      ]);
      filesSnap.forEach((d) => contents.files.push({ id: d.id, ...d.data() }));
      subfoldersSnap.forEach((d) => contents.subfolders.push({ id: d.id, ...d.data() }));
    }

    return {
      valid: true,
      share: shareData,
      item,
      contents,
    };
  } catch (error) {
    return { valid: false, error: "Error al cargar el recurso compartido." };
  }
};

// Obtiene todos los recursos compartidos del sistema (para Central - Superadmin)
export const getAllSharedResources = async () => {
  try {
    const snap = await getDocs(collection(db, COLLECTION_NAME));
    const shares = [];
    snap.forEach((d) => shares.push({ id: d.id, ...d.data() }));
    return shares.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  } catch (error) {
    throw error;
  }
};
