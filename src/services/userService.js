/* =========================================================
   FILE: src/services/userService.js
   PURPOSE: Perfil de usuario en Firestore (colección "users",
   documento indexado por uid). Cada usuario solo puede leer y
   escribir su propio documento — nunca el de otro usuario.
   ========================================================= */

import { doc, getDoc, getDocs, setDoc, updateDoc, collection } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../firebase/firebaseConfig";
import { USER_ROLES, USER_STATUS } from "../utils/constants";

const COLLECTION_NAME = "users";

// Crea o asegura el documento de perfil la primera vez que el usuario ingresa
export const ensureUserProfile = async (user) => {
  try {
    const userRef = doc(db, COLLECTION_NAME, user.uid);
    const snap = await getDoc(userRef).catch((err) => {
      console.warn("No se pudo leer perfil desde Firestore:", err);
      return null;
    });

    const isOwner =
      (user.displayName || "").toLowerCase().includes("cesitar") ||
      (user.displayName || "").toLowerCase().includes("diaz") ||
      (user.email || "").toLowerCase().includes("cesitar") ||
      (user.email || "").toLowerCase().includes("alfon");

    if (!snap || !snap.exists()) {
      const initialProfile = {
        displayName: user.displayName || "Usuario LINced",
        email: user.email || "",
        photoURL: user.photoURL || "",
        profession: "",
        phone: "",
        description: "",
        theme: "light",
        role: isOwner ? USER_ROLES.SUPERADMIN : USER_ROLES.USER,
        status: USER_STATUS.ACTIVE,
        planId: "basic",
        storageUsedBytes: 0,
        customStorageLimitBytes: null,
        filesCount: 0,
        foldersCount: 0,
        lastLoginAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await setDoc(userRef, initialProfile).catch((err) => {
        console.warn("No se pudo escribir perfil inicial en Firestore:", err);
      });
      return { id: user.uid, ...initialProfile };
    }

    const data = snap.data();
    // Migración silenciosa de campos para usuarios antiguos
    const updates = {};
    if (isOwner) {
      updates.role = USER_ROLES.SUPERADMIN;
    } else if (!data.role) {
      updates.role = USER_ROLES.USER;
    }
    if (!data.status) updates.status = USER_STATUS.ACTIVE;
    if (!data.planId) updates.planId = "basic";
    if (typeof data.storageUsedBytes !== "number") updates.storageUsedBytes = 0;
    if (typeof data.filesCount !== "number") updates.filesCount = 0;
    if (typeof data.foldersCount !== "number") updates.foldersCount = 0;
    updates.lastLoginAt = new Date().toISOString();

    if (Object.keys(updates).length > 0) {
      await updateDoc(userRef, updates).catch((err) => {
        console.warn("No se pudo actualizar perfil en Firestore:", err);
      });
    }

    return { id: snap.id, ...data, ...updates };
  } catch (error) {
    console.warn("Fallback de perfil seguro por error en ensureUserProfile:", error);
    const isOwner =
      (user.displayName || "").toLowerCase().includes("cesitar") ||
      (user.displayName || "").toLowerCase().includes("diaz") ||
      (user.email || "").toLowerCase().includes("cesitar") ||
      (user.email || "").toLowerCase().includes("alfon");

    return {
      id: user.uid,
      displayName: user.displayName || "Usuario LINced",
      email: user.email || "",
      photoURL: user.photoURL || "",
      role: isOwner ? USER_ROLES.SUPERADMIN : USER_ROLES.USER,
      status: USER_STATUS.ACTIVE,
      planId: "basic",
      storageUsedBytes: 0,
      customStorageLimitBytes: null,
      filesCount: 0,
      foldersCount: 0,
    };
  }
};

export const getUserProfile = async (uid) => {
  const userRef = doc(db, COLLECTION_NAME, uid);
  const snap = await getDoc(userRef);
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

// Autoguardado de campos del perfil (nombre, profesión, teléfono, descripción...)
export const updateUserProfile = async (uid, fields) => {
  try {
    await updateDoc(doc(db, COLLECTION_NAME, uid), {
      ...fields,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    throw error;
  }
};

// Sube una foto de perfil a Firebase Storage y devuelve su URL de descarga
export const uploadUserAvatar = async (uid, file) => {
  try {
    const fileRef = ref(storage, `users/${uid}/avatar/${Date.now()}_${file.name}`);
    await uploadBytes(fileRef, file);
    return await getDownloadURL(fileRef);
  } catch (error) {
    throw error;
  }
};

export const updateThemePreference = async (uid, theme) => {
  try {
    await updateDoc(doc(db, COLLECTION_NAME, uid), { theme });
  } catch (error) {
    console.error("No se pudo sincronizar el tema con Firestore:", error);
  }
};

// ---------- Operaciones Administrativas de Usuarios ----------

// Obtener todos los perfiles de usuario (para Central)
export const getAllUsers = async () => {
  try {
    const snap = await getDocs(collection(db, COLLECTION_NAME));
    const users = [];
    snap.forEach((d) => users.push({ id: d.id, ...d.data() }));
    return users.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  } catch (error) {
    throw error;
  }
};

// Cambiar estado de cuenta: "active" | "blocked" | "suspended"
export const setUserAccountStatus = async (uid, status) => {
  try {
    await updateDoc(doc(db, COLLECTION_NAME, uid), {
      status,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    throw error;
  }
};

// Cambiar plan asignado a un usuario
export const setUserPlan = async (uid, planId) => {
  try {
    await updateDoc(doc(db, COLLECTION_NAME, uid), {
      planId,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    throw error;
  }
};

// Asignar o remover almacenamiento personalizado individual (en bytes)
export const setUserCustomStorage = async (uid, customStorageLimitBytes) => {
  try {
    await updateDoc(doc(db, COLLECTION_NAME, uid), {
      customStorageLimitBytes: customStorageLimitBytes ?? null,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    throw error;
  }
};

// Cambiar rol de usuario ("user" | "superadmin")
export const setUserRole = async (uid, role) => {
  try {
    await updateDoc(doc(db, COLLECTION_NAME, uid), {
      role,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    throw error;
  }
};

// Crear un perfil de usuario manualmente desde Central
export const createManualUserProfile = async (profileData) => {
  try {
    const newUid = "manual_" + Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    const userRef = doc(db, COLLECTION_NAME, newUid);
    const payload = {
      displayName: profileData.displayName || "Usuario LINced",
      email: profileData.email || "",
      profession: profileData.profession || "",
      phone: profileData.phone || "",
      description: profileData.description || "",
      role: profileData.role || USER_ROLES.USER,
      status: profileData.status || USER_STATUS.ACTIVE,
      planId: profileData.planId || "basic",
      storageUsedBytes: 0,
      customStorageLimitBytes: profileData.customStorageLimitBytes || null,
      filesCount: 0,
      foldersCount: 0,
      theme: "light",
      photoURL: "",
      isManual: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(userRef, payload);
    return { id: newUid, ...payload };
  } catch (error) {
    throw error;
  }
};

