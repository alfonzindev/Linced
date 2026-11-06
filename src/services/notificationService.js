/* =========================================================
   FILE: src/services/notificationService.js
   PURPOSE: Gestión de notificaciones del usuario en Firestore
   (creación, listado, marcado de lectura y eliminación individual
   o total).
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
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";

const COLLECTION_NAME = "notifications";

// Crear una notificación para el usuario
export const createNotification = async (userId, { title, message, type = "info", projectId = null }) => {
  try {
    await addDoc(collection(db, COLLECTION_NAME), {
      userId,
      title,
      message,
      type,
      projectId,
      read: false,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    // Una notificación fallida no debe romper la acción principal del usuario
    console.error("No se pudo crear la notificación:", error);
  }
};

// Obtener notificaciones recientes del usuario (por defecto, últimas 20)
export const getUserNotifications = async (userId, max = 20) => {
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
    // Si el índice compuesto aún no existe, se recurre a una consulta simple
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

// Marcar una notificación como leída
export const markNotificationAsRead = async (notificationId) => {
  try {
    await updateDoc(doc(db, COLLECTION_NAME, notificationId), { read: true });
  } catch (error) {
    throw error;
  }
};

// Marcar todas las notificaciones visibles como leídas
export const markAllAsRead = async (notifications) => {
  await Promise.all(
    notifications.filter((n) => !n.read).map((n) => markNotificationAsRead(n.id))
  );
};

// Eliminar una notificación puntual
export const deleteNotification = async (notificationId) => {
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, notificationId));
  } catch (error) {
    throw error;
  }
};

// Eliminar TODAS las notificaciones del usuario (no solo las cargadas en pantalla)
export const deleteAllNotifications = async (userId) => {
  try {
    const q = query(collection(db, COLLECTION_NAME), where("userId", "==", userId));
    const snapshot = await getDocs(q);
    await Promise.all(snapshot.docs.map((docSnap) => deleteDoc(docSnap.ref)));
  } catch (error) {
    throw error;
  }
};
