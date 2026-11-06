/*
  FILE: src/services/projectService.js
  PURPOSE: Gestión completa de proyectos: creación, lectura, edición
  en vivo (auto-save), favoritos, documentos en Storage, y papelera
  con retención de 24 horas y limpieza definitiva automática.
*/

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
import { isTrashExpired } from "../utils/dateUtils";

const COLLECTION_NAME = "projects";

// Crear un proyecto nuevo
export const createProject = async (userId) => {
  try {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      userId,
      name: "Proyecto sin título",
      description: "Agrega una descripción breve del proyecto...",
      category: "Sistema Web",
      subtopic: "",
      content: "",
      state: "Planificación",
      technologies: [],
      coverImage: "",
      favorite: false,
      links: [
        { id: "1", title: "Enlace principal", url: "", isMain: true },
      ],
      documents: [],
      isDeleted: false,
      deletedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    logActivity(userId, { type: "created", projectId: docRef.id, projectName: "Proyecto sin título" });
    createNotification(userId, {
      title: "Proyecto creado",
      message: "Se creó un nuevo proyecto en tu espacio.",
      type: "success",
      projectId: docRef.id,
    });

    return docRef.id;
  } catch (error) {
    throw error;
  }
};

// Obtener proyectos activos (no eliminados) del usuario
export const getUserProjects = async (userId) => {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where("userId", "==", userId),
      where("isDeleted", "==", false)
    );
    const querySnapshot = await getDocs(q);
    const projects = [];
    querySnapshot.forEach((docSnap) => projects.push({ id: docSnap.id, ...docSnap.data() }));
    return projects.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  } catch (error) {
    throw error;
  }
};

// Obtener proyectos en la Papelera
export const getTrashProjects = async (userId) => {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where("userId", "==", userId),
      where("isDeleted", "==", true)
    );
    const querySnapshot = await getDocs(q);
    const projects = [];
    querySnapshot.forEach((docSnap) => projects.push({ id: docSnap.id, ...docSnap.data() }));
    return projects.sort((a, b) => new Date(b.deletedAt) - new Date(a.deletedAt));
  } catch (error) {
    throw error;
  }
};

// Actualizar cualquier campo en vivo (usado por el auto-save con debounce)
export const updateProjectField = async (projectId, updatedFields) => {
  try {
    const projectRef = doc(db, COLLECTION_NAME, projectId);
    await updateDoc(projectRef, {
      ...updatedFields,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    throw error;
  }
};

// Alternar favorito (usado desde la tarjeta y desde el detalle)
export const toggleFavoriteProject = async (userId, project) => {
  const nextValue = !project.favorite;
  await updateProjectField(project.id, { favorite: nextValue });
  logActivity(userId, {
    type: nextValue ? "favorited" : "unfavorited",
    projectId: project.id,
    projectName: project.name,
  });
  return nextValue;
};

// Subir documento (PDF, DOC, DOCX) a Firebase Storage
export const uploadProjectDocument = async (userId, projectId, projectName, file) => {
  try {
    const fileRef = ref(storage, `projects/${projectId}/documents/${Date.now()}_${file.name}`);
    await uploadBytes(fileRef, file);
    const downloadURL = await getDownloadURL(fileRef);

    const docData = {
      id: Date.now().toString(),
      name: file.name,
      url: downloadURL,
      storagePath: fileRef.fullPath,
      uploadedAt: new Date().toISOString(),
    };

    logActivity(userId, { type: "document_added", projectId, projectName, detail: file.name });
    createNotification(userId, {
      title: "Documento agregado",
      message: `Se agregó ${file.name} en ${projectName}.`,
      type: "info",
      projectId,
    });

    return docData;
  } catch (error) {
    throw error;
  }
};

// Subir una imagen de portada a Firebase Storage y devolver su URL
export const uploadProjectCover = async (projectId, file) => {
  try {
    const fileRef = ref(storage, `projects/${projectId}/cover/${Date.now()}_${file.name}`);
    await uploadBytes(fileRef, file);
    const downloadURL = await getDownloadURL(fileRef);
    return downloadURL;
  } catch (error) {
    throw error;
  }
};

// Mover a la papelera (permanece 24 horas antes de purgarse)
export const moveToTrash = async (userId, project) => {
  try {
    const projectRef = doc(db, COLLECTION_NAME, project.id);
    await updateDoc(projectRef, {
      isDeleted: true,
      deletedAt: new Date().toISOString(),
    });
    logActivity(userId, { type: "trashed", projectId: project.id, projectName: project.name });
    createNotification(userId, {
      title: "Proyecto enviado a la papelera",
      message: `${project.name} se eliminó y estará disponible 24 horas para restaurarlo.`,
      type: "warning",
      projectId: project.id,
    });
  } catch (error) {
    throw error;
  }
};

// Restaurar desde la papelera
export const restoreFromTrash = async (userId, project) => {
  try {
    const projectRef = doc(db, COLLECTION_NAME, project.id);
    await updateDoc(projectRef, {
      isDeleted: false,
      deletedAt: null,
    });
    logActivity(userId, { type: "restored", projectId: project.id, projectName: project.name });
    createNotification(userId, {
      title: "Proyecto restaurado",
      message: `${project.name} volvió a tus proyectos activos.`,
      type: "success",
      projectId: project.id,
    });
  } catch (error) {
    throw error;
  }
};

// Eliminar definitivamente (borra Firestore + archivos asociados en Storage)
export const deleteProjectPermanently = async (projectId, documents = []) => {
  try {
    for (const docItem of documents) {
      if (docItem.storagePath) {
        const fileRef = ref(storage, docItem.storagePath);
        await deleteObject(fileRef).catch(() => {});
      }
    }
    await deleteDoc(doc(db, COLLECTION_NAME, projectId));
  } catch (error) {
    throw error;
  }
};

// Revisa la papelera del usuario y purga definitivamente lo que ya cumplió 24 horas
export const purgeExpiredTrash = async (userId) => {
  try {
    const trashed = await getTrashProjects(userId);
    const expired = trashed.filter((p) => isTrashExpired(p.deletedAt));
    await Promise.all(expired.map((p) => deleteProjectPermanently(p.id, p.documents || [])));
    return expired.length;
  } catch (error) {
    console.error("No se pudo purgar la papelera automáticamente:", error);
    return 0;
  }
};

// Elimina un documento de un proyecto (Storage + array en Firestore)
export const deleteProjectDocument = async (project, docItem) => {
  try {
    if (docItem.storagePath) {
      await deleteObject(ref(storage, docItem.storagePath)).catch(() => {});
    }
    const newDocs = (project.documents || []).filter((d) => d.id !== docItem.id);
    await updateProjectField(project.id, { documents: newDocs });
    return newDocs;
  } catch (error) {
    throw error;
  }
};
