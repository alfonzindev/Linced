/* =========================================================
   FILE: src/services/activityService.js
   PURPOSE: Registro de actividad reciente del usuario (crear,
   actualizar, marcar favorito, enviar/restaurar de papelera,
   agregar documento) para alimentar el panel "Actividad reciente".
   ========================================================= */

import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";

const COLLECTION_NAME = "activity";

// Tipos: created | updated | favorited | unfavorited | trashed | restored | document_added
export const logActivity = async (userId, { type, projectId = null, projectName = "", detail = "" }) => {
  try {
    await addDoc(collection(db, COLLECTION_NAME), {
      userId,
      type,
      projectId,
      projectName,
      detail,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("No se pudo registrar la actividad:", error);
  }
};

export const getRecentActivity = async (userId, max = 8) => {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where("userId", "==", userId),
      orderBy("createdAt", "desc"),
      limit(max)
    );
    const snapshot = await getDocs(q);
    const items = [];
    snapshot.forEach((docSnap) => items.push({ id: docSnap.id, ...docSnap.data() }));
    return items;
  } catch (error) {
    try {
      const fallbackQ = query(collection(db, COLLECTION_NAME), where("userId", "==", userId));
      const snapshot = await getDocs(fallbackQ);
      const items = [];
      snapshot.forEach((docSnap) => items.push({ id: docSnap.id, ...docSnap.data() }));
      return items
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, max);
    } catch (fallbackError) {
      throw fallbackError;
    }
  }
};

export const ACTIVITY_LABELS = {
  created: "Creaste un proyecto nuevo",
  updated: "Actualizaste un proyecto",
  favorited: "Marcaste como favorito",
  unfavorited: "Quitaste de favoritos",
  trashed: "Eliminaste un proyecto",
  restored: "Restauraste un proyecto",
  document_added: "Agregaste un documento",
};
