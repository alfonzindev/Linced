/* =========================================================
   FILE: src/services/fileService.js
   PURPOSE: Gestión completa del sistema de archivos tipo Google Drive
   para LINced: carpetas, archivos, cuotas de almacenamiento,
   navegación jerárquica, papelera y eliminación definitiva.
   ========================================================= */

import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  increment,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { db, storage } from "../firebase/firebaseConfig";
import { logActivity } from "./activityService";
import { createNotification } from "./notificationService";
import { getEffectiveStorageLimit, getPlanById } from "./planService";
import { getUserProfile } from "./userService";

const FOLDERS_COLLECTION = "folders";
const FILES_COLLECTION = "files";

// ---------- CARPETAS ----------

// Crear una carpeta nueva
export const createFolder = async (userId, { name = "Nueva carpeta", parentFolderId = null }) => {
  try {
    const docRef = await addDoc(collection(db, FOLDERS_COLLECTION), {
      userId,
      name: name.trim() || "Nueva carpeta",
      parentFolderId: parentFolderId || null,
      isDeleted: false,
      deletedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Incrementar conteo de carpetas en el perfil
    await updateDoc(doc(db, "users", userId), {
      foldersCount: increment(1),
    }).catch(() => {});

    logActivity(userId, {
      type: "created",
      projectName: name,
      detail: "folder",
    });

    return docRef.id;
  } catch (error) {
    throw error;
  }
};

// Obtener carpetas activas de un usuario en un nivel específico
export const getUserFolders = async (userId, parentFolderId = null) => {
  try {
    const q = query(
      collection(db, FOLDERS_COLLECTION),
      where("userId", "==", userId),
      where("isDeleted", "==", false)
    );
    const snap = await getDocs(q);
    const all = [];
    snap.forEach((d) => all.push({ id: d.id, ...d.data() }));

    // Filtrar por parentFolderId en memoria para soportar carpetas raíz con null
    return all
      .filter((f) => (parentFolderId ? f.parentFolderId === parentFolderId : !f.parentFolderId))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    console.warn("No se pudieron cargar carpetas de Firestore:", error);
    return [];
  }
};

// Obtener todas las carpetas activas del usuario (para el árbol de mover o breadcrumbs)
export const getAllUserFolders = async (userId) => {
  try {
    const q = query(
      collection(db, FOLDERS_COLLECTION),
      where("userId", "==", userId),
      where("isDeleted", "==", false)
    );
    const snap = await getDocs(q);
    const all = [];
    snap.forEach((d) => all.push({ id: d.id, ...d.data() }));
    return all.sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    console.warn("No se pudieron cargar todas las carpetas:", error);
    return [];
  }
};

// Renombrar carpeta
export const renameFolder = async (userId, folderId, newName) => {
  try {
    await updateDoc(doc(db, FOLDERS_COLLECTION, folderId), {
      name: newName.trim(),
      updatedAt: new Date().toISOString(),
    });
    logActivity(userId, { type: "updated", projectName: newName, detail: "folder_rename" });
  } catch (error) {
    throw error;
  }
};

// Mover carpeta a otra carpeta
export const moveFolder = async (userId, folderId, targetParentFolderId) => {
  try {
    // Evitar mover dentro de sí misma
    if (folderId === targetParentFolderId) {
      throw new Error("No puedes mover una carpeta dentro de sí misma.");
    }
    await updateDoc(doc(db, FOLDERS_COLLECTION, folderId), {
      parentFolderId: targetParentFolderId || null,
      updatedAt: new Date().toISOString(),
    });
    logActivity(userId, { type: "updated", detail: "folder_move" });
  } catch (error) {
    throw error;
  }
};

// Enviar carpeta a la papelera (recursivo lógico)
export const moveFolderToTrash = async (userId, folder) => {
  try {
    const now = new Date().toISOString();
    await updateDoc(doc(db, FOLDERS_COLLECTION, folder.id), {
      isDeleted: true,
      deletedAt: now,
    });
    logActivity(userId, { type: "trashed", projectName: folder.name, detail: "folder" });
  } catch (error) {
    throw error;
  }
};

// Restaurar carpeta desde papelera
export const restoreFolderFromTrash = async (userId, folder) => {
  try {
    await updateDoc(doc(db, FOLDERS_COLLECTION, folder.id), {
      isDeleted: false,
      deletedAt: null,
    });
    logActivity(userId, { type: "restored", projectName: folder.name, detail: "folder" });
  } catch (error) {
    throw error;
  }
};

// Eliminar carpeta definitivamente
export const deleteFolderPermanently = async (userId, folderId) => {
  try {
    await deleteDoc(doc(db, FOLDERS_COLLECTION, folderId));
    await updateDoc(doc(db, "users", userId), {
      foldersCount: increment(-1),
    }).catch(() => {});
  } catch (error) {
    throw error;
  }
};

// ---------- ARCHIVOS ----------

// Obtener extensión del archivo
export const getFileExtension = (filename = "") => {
  const parts = filename.split(".");
  return parts.length > 1 ? parts.pop().toLowerCase() : "";
};

// Subir un archivo con validación de cuota y metadatos completos
export const uploadFile = async (userId, file, folderId = null) => {
  try {
    // 1. Obtener perfil de usuario y límite de plan
    const profile = await getUserProfile(userId);
    const plan = await getPlanById(profile?.planId || "basic");
    const limitBytes = getEffectiveStorageLimit(profile, plan);
    const currentUsed = profile?.storageUsedBytes || 0;

    // 2. Validar tamaño máximo por archivo según plan
    if (plan?.maxFileSizeBytes && file.size > plan.maxFileSizeBytes) {
      throw new Error(
        `El archivo supera el tamaño máximo permitido de tu plan (${(plan.maxFileSizeBytes / (1024 * 1024)).toFixed(0)} MB).`
      );
    }

    // 3. Validar si supera el almacenamiento total disponible
    if (currentUsed + file.size > limitBytes) {
      throw new Error(
        "Almacenamiento insuficiente. Has alcanzado el límite de tu plan. Libera espacio o solicita mayor capacidad."
      );
    }

    // 4. Subir a Firebase Storage
    const fileId = Date.now().toString() + "_" + Math.random().toString(36).substr(2, 6);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `users/${userId}/files/${fileId}_${safeName}`;
    const fileRef = ref(storage, storagePath);

    await uploadBytes(fileRef, file);
    const downloadURL = await getDownloadURL(fileRef);

    // 5. Guardar metadatos en Firestore
    const extension = getFileExtension(file.name);
    const fileDoc = {
      userId,
      name: file.name,
      extension,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      storagePath,
      downloadURL,
      folderId: folderId || null,
      isDeleted: false,
      deletedAt: null,
      shared: {
        isShared: false,
        token: null,
        permission: "reader",
        expiresAt: null,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const docRef = await addDoc(collection(db, FILES_COLLECTION), fileDoc);

    // 6. Actualizar atómicamente el almacenamiento usado y conteo de archivos en el perfil
    await updateDoc(doc(db, "users", userId), {
      storageUsedBytes: increment(file.size),
      filesCount: increment(1),
    }).catch(() => {});

    logActivity(userId, {
      type: "document_added",
      projectName: file.name,
      detail: `file_${extension}`,
    });

    createNotification(userId, {
      title: "Archivo subido",
      message: `Se subió "${file.name}" a tus documentos.`,
      type: "success",
    });

    return { id: docRef.id, ...fileDoc };
  } catch (error) {
    throw error;
  }
};

// Obtener archivos activos de un usuario en una carpeta específica
export const getUserFiles = async (userId, folderId = null) => {
  try {
    const q = query(
      collection(db, FILES_COLLECTION),
      where("userId", "==", userId),
      where("isDeleted", "==", false)
    );
    const snap = await getDocs(q);
    const all = [];
    snap.forEach((d) => all.push({ id: d.id, ...d.data() }));

    return all.filter((f) => (folderId ? f.folderId === folderId : !f.folderId));
  } catch (error) {
    console.warn("No se pudieron cargar archivos de Firestore:", error);
    return [];
  }
};

// Obtener todos los archivos activos del usuario (para búsqueda global)
export const getAllUserFiles = async (userId) => {
  try {
    const q = query(
      collection(db, FILES_COLLECTION),
      where("userId", "==", userId),
      where("isDeleted", "==", false)
    );
    const snap = await getDocs(q);
    const all = [];
    snap.forEach((d) => all.push({ id: d.id, ...d.data() }));
    return all;
  } catch (error) {
    console.warn("No se pudieron cargar todos los archivos:", error);
    return [];
  }
};

// Renombrar archivo
export const renameFile = async (userId, fileId, newName) => {
  try {
    const extension = getFileExtension(newName);
    await updateDoc(doc(db, FILES_COLLECTION, fileId), {
      name: newName.trim(),
      extension,
      updatedAt: new Date().toISOString(),
    });
    logActivity(userId, { type: "updated", projectName: newName, detail: "file_rename" });
  } catch (error) {
    throw error;
  }
};

// Mover archivo a otra carpeta
export const moveFile = async (userId, fileId, targetFolderId) => {
  try {
    await updateDoc(doc(db, FILES_COLLECTION, fileId), {
      folderId: targetFolderId || null,
      updatedAt: new Date().toISOString(),
    });
    logActivity(userId, { type: "updated", detail: "file_move" });
  } catch (error) {
    throw error;
  }
};

// Enviar archivo a la papelera (permanece en almacenamiento hasta eliminación definitiva)
export const moveFileToTrash = async (userId, file) => {
  try {
    const now = new Date().toISOString();
    await updateDoc(doc(db, FILES_COLLECTION, file.id), {
      isDeleted: true,
      deletedAt: now,
    });
    logActivity(userId, { type: "trashed", projectName: file.name, detail: "file" });
  } catch (error) {
    throw error;
  }
};

// Restaurar archivo de la papelera
export const restoreFileFromTrash = async (userId, file) => {
  try {
    await updateDoc(doc(db, FILES_COLLECTION, file.id), {
      isDeleted: false,
      deletedAt: null,
    });
    logActivity(userId, { type: "restored", projectName: file.name, detail: "file" });
  } catch (error) {
    throw error;
  }
};

// Eliminar archivo definitivamente (borra Storage + Firestore y descuenta almacenamiento)
export const deleteFilePermanently = async (userId, file) => {
  try {
    // 1. Borrar de Firebase Storage
    if (file.storagePath) {
      const fileRef = ref(storage, file.storagePath);
      await deleteObject(fileRef).catch((err) => {
        console.warn("No se pudo eliminar de Storage (quizá ya no existía):", err);
      });
    }

    // 2. Borrar documento en Firestore
    await deleteDoc(doc(db, FILES_COLLECTION, file.id));

    // 3. Descontar tamaño y restar conteo
    const sizeToSubtract = -(file.size || 0);
    await updateDoc(doc(db, "users", userId), {
      storageUsedBytes: increment(sizeToSubtract),
      filesCount: increment(-1),
    }).catch(() => {});
  } catch (error) {
    throw error;
  }
};

// ---------- PAPELERA UNIFICADA DE DOCUMENTOS ----------

// Obtener elementos en papelera (archivos y carpetas)
export const getTrashFilesAndFolders = async (userId) => {
  try {
    const [foldersSnap, filesSnap] = await Promise.all([
      getDocs(query(collection(db, FOLDERS_COLLECTION), where("userId", "==", userId), where("isDeleted", "==", true))).catch(() => ({ forEach: () => {} })),
      getDocs(query(collection(db, FILES_COLLECTION), where("userId", "==", userId), where("isDeleted", "==", true))).catch(() => ({ forEach: () => {} })),
    ]);

    const folders = [];
    foldersSnap.forEach((d) => folders.push({ id: d.id, isFolder: true, ...d.data() }));

    const files = [];
    filesSnap.forEach((d) => files.push({ id: d.id, isFolder: false, ...d.data() }));

    return [...folders, ...files].sort((a, b) => new Date(b.deletedAt || 0) - new Date(a.deletedAt || 0));
  } catch (error) {
    console.warn("No se pudo cargar la papelera de archivos:", error);
    return [];
  }
};

// Purgar elementos de papelera mayores a X días (ej. 30 días)
export const purgeExpiredFileTrash = async (userId, maxDays = 30) => {
  try {
    const maxAgeMs = maxDays * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const trashed = await getTrashFilesAndFolders(userId);

    const expired = trashed.filter((item) => {
      if (!item.deletedAt) return false;
      return now - new Date(item.deletedAt).getTime() >= maxAgeMs;
    });

    for (const item of expired) {
      if (item.isFolder) {
        await deleteFolderPermanently(userId, item.id);
      } else {
        await deleteFilePermanently(userId, item);
      }
    }

    return expired.length;
  } catch (error) {
    console.error("Error al purgar papelera de archivos:", error);
    return 0;
  }
};

// Recalcular almacenamiento real del usuario (herramienta de sincronización y consistencia)
export const recalculateUserStorageUsage = async (userId) => {
  try {
    const snap = await getDocs(query(collection(db, FILES_COLLECTION), where("userId", "==", userId)));
    let totalBytes = 0;
    let activeFiles = 0;
    snap.forEach((d) => {
      const data = d.data();
      totalBytes += Number(data.size) || 0;
      if (!data.isDeleted) activeFiles++;
    });

    const folderSnap = await getDocs(query(collection(db, FOLDERS_COLLECTION), where("userId", "==", userId), where("isDeleted", "==", false)));

    await updateDoc(doc(db, "users", userId), {
      storageUsedBytes: totalBytes,
      filesCount: activeFiles,
      foldersCount: folderSnap.size,
      updatedAt: new Date().toISOString(),
    });

    return { totalBytes, filesCount: activeFiles, foldersCount: folderSnap.size };
  } catch (error) {
    console.error("Error recalculando uso de almacenamiento:", error);
    throw error;
  }
};
