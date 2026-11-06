/* =========================================================
   FILE: src/services/taskService.js
   PURPOSE: Gestión integral de tareas en LINced:
   sprints, prioridades, checklist con progreso, comentarios,
   fechas de inicio y vencimiento, archivos adjuntos y vinculación
   con el módulo de Documentos.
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
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { db, storage } from "../firebase/firebaseConfig";
import { logActivity } from "./activityService";
import { createNotification } from "./notificationService";

const COLLECTION_NAME = "tasks";

export const createTask = async (
  userId,
  {
    projectId = null,
    projectName = "",
    title = "Nueva tarea",
    sprint = "",
    priority = "Media",
    category = "",
    role = "",
    startDate = null,
    dueDate = null,
  } = {}
) => {
  try {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      userId,
      title: title || "Nueva tarea",
      description: "",
      status: "Pendiente",
      priority: priority || "Media",
      sprint: sprint || "",
      category: category || "",
      role: role || "",
      startDate: startDate || null,
      dueDate: dueDate || null,
      members: [],
      projectId: projectId || null,
      projectName: projectName || "",
      checklist: [],
      comments: [],
      attachments: [],
      linkedFiles: [],
      dueNotified: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    logActivity(userId, {
      type: "created",
      projectId: docRef.id,
      projectName: title || "Nueva tarea",
      detail: "task",
    });

    return docRef.id;
  } catch (error) {
    throw error;
  }
};

export const getUserTasks = async (userId) => {
  try {
    const q = query(collection(db, COLLECTION_NAME), where("userId", "==", userId));
    const snapshot = await getDocs(q);
    const tasks = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      tasks.push({
        id: docSnap.id,
        checklist: [],
        comments: [],
        linkedFiles: [],
        priority: "Media",
        ...data,
      });
    });

    return tasks.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return new Date(b.updatedAt) - new Date(a.updatedAt);
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    });
  } catch (error) {
    throw error;
  }
};

export const updateTaskField = async (taskId, updatedFields) => {
  try {
    await updateDoc(doc(db, COLLECTION_NAME, taskId), {
      ...updatedFields,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    throw error;
  }
};

export const deleteTask = async (task) => {
  try {
    // Borrar adjuntos físicos propios de la tarea en Storage
    for (const file of task.attachments || []) {
      if (file.storagePath) {
        await deleteObject(ref(storage, file.storagePath)).catch(() => {});
      }
    }
    // Nota: los linkedFiles no se borran de Storage porque pertenecen a Documentos
    await deleteDoc(doc(db, COLLECTION_NAME, task.id));
  } catch (error) {
    throw error;
  }
};

// Adjunta un archivo físico nuevo directo a la tarea
export const uploadTaskAttachment = async (taskId, file) => {
  try {
    const fileRef = ref(storage, `tasks/${taskId}/attachments/${Date.now()}_${file.name}`);
    await uploadBytes(fileRef, file);
    const url = await getDownloadURL(fileRef);
    return {
      id: Date.now().toString(),
      name: file.name,
      url,
      storagePath: fileRef.fullPath,
      size: file.size,
      type: file.type,
      uploadedAt: new Date().toISOString(),
    };
  } catch (error) {
    throw error;
  }
};

export const deleteTaskAttachment = async (task, attachment) => {
  try {
    if (attachment.storagePath) {
      await deleteObject(ref(storage, attachment.storagePath)).catch(() => {});
    }
    const remaining = (task.attachments || []).filter((a) => a.id !== attachment.id);
    await updateTaskField(task.id, { attachments: remaining });
    return remaining;
  } catch (error) {
    throw error;
  }
};

// ---------- CHECKLIST ----------

export const addChecklistItem = async (taskId, currentChecklist = [], title) => {
  if (!title?.trim()) return currentChecklist;
  const newItem = {
    id: Date.now().toString() + Math.random().toString(36).substr(2, 4),
    title: title.trim(),
    completed: false,
    createdAt: new Date().toISOString(),
  };
  const nextList = [...currentChecklist, newItem];
  await updateTaskField(taskId, { checklist: nextList });
  return nextList;
};

export const toggleChecklistItem = async (taskId, currentChecklist = [], itemId) => {
  const nextList = currentChecklist.map((item) =>
    item.id === itemId ? { ...item, completed: !item.completed } : item
  );
  await updateTaskField(taskId, { checklist: nextList });
  return nextList;
};

export const deleteChecklistItem = async (taskId, currentChecklist = [], itemId) => {
  const nextList = currentChecklist.filter((item) => item.id !== itemId);
  await updateTaskField(taskId, { checklist: nextList });
  return nextList;
};

export const editChecklistItem = async (taskId, currentChecklist = [], itemId, newTitle) => {
  const nextList = currentChecklist.map((item) =>
    item.id === itemId ? { ...item, title: newTitle.trim() } : item
  );
  await updateTaskField(taskId, { checklist: nextList });
  return nextList;
};

// ---------- COMENTARIOS ----------

export const addTaskComment = async (taskId, currentComments = [], { userId, userName, userPhoto, text }) => {
  if (!text?.trim()) return currentComments;
  const newComment = {
    id: Date.now().toString() + Math.random().toString(36).substr(2, 4),
    userId,
    userName: userName || "Usuario LINced",
    userPhoto: userPhoto || "",
    text: text.trim(),
    createdAt: new Date().toISOString(),
  };
  const nextComments = [...currentComments, newComment];
  await updateTaskField(taskId, { comments: nextComments });
  return nextComments;
};

export const editTaskComment = async (taskId, currentComments = [], commentId, newText) => {
  const nextComments = currentComments.map((c) =>
    c.id === commentId ? { ...c, text: newText.trim(), editedAt: new Date().toISOString() } : c
  );
  await updateTaskField(taskId, { comments: nextComments });
  return nextComments;
};

export const deleteTaskComment = async (taskId, currentComments = [], commentId) => {
  const nextComments = currentComments.filter((c) => c.id !== commentId);
  await updateTaskField(taskId, { comments: nextComments });
  return nextComments;
};

// ---------- VINCULAR DOCUMENTOS DE LA BIBLIOTECA ----------

export const linkFileToTask = async (taskId, currentLinkedFiles = [], file) => {
  if (currentLinkedFiles.some((f) => f.id === file.id)) return currentLinkedFiles;
  const newLink = {
    id: file.id,
    name: file.name,
    size: file.size,
    extension: file.extension || "",
    downloadURL: file.downloadURL || "",
    mimeType: file.mimeType || "",
    linkedAt: new Date().toISOString(),
  };
  const nextLinked = [...currentLinkedFiles, newLink];
  await updateTaskField(taskId, { linkedFiles: nextLinked });
  return nextLinked;
};

export const unlinkFileFromTask = async (taskId, currentLinkedFiles = [], fileId) => {
  const nextLinked = currentLinkedFiles.filter((f) => f.id !== fileId);
  await updateTaskField(taskId, { linkedFiles: nextLinked });
  return nextLinked;
};

// Notificación de tareas vencidas
export const checkAndNotifyDueTasks = async (userId, tasks) => {
  const now = Date.now();
  const due = tasks.filter(
    (t) =>
      t.dueDate &&
      !t.dueNotified &&
      t.status !== "Completada" &&
      new Date(t.dueDate).getTime() <= now
  );

  await Promise.all(
    due.map(async (task) => {
      await createNotification(userId, {
        title: "Tarea vencida",
        message: `"${task.title}" llegó a su fecha límite.`,
        type: "warning",
        projectId: task.id,
      });
      await updateTaskField(task.id, { dueNotified: true });
    })
  );

  return due.length;
};
